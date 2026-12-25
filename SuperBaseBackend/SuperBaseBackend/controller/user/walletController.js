import crypto from 'crypto';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import User from '../../models/auth/User.model.js';
import { FinancePayoutRequest } from '../../models/finance/FinanceLedger.model.js';

const generateTxRef = () =>
  `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

// @desc    Get user wallet, escrow, bank accounts & transaction summary
// @route   GET /wallet/view
// @access  Private
export const getWalletOverview = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: User ID missing.' });
    }

    const user = await User.findById(userId).select(
      'walletBalance pendingWithdrawal cautionEscrows transactions bankAccounts'
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const totalCautionFeeHeld = (user.cautionEscrows || []).reduce((sum, item) => {
      if (['Active Tenancy', 'Checked Out', 'Inspection Pending'].includes(item.status)) {
        return sum + (item.cautionAmount || 0);
      }
      return sum;
    }, 0);

    const formattedBookings = (user.cautionEscrows || []).map((escrow) => ({
      id: escrow.bookingId,
      _id: escrow._id,
      title: escrow.propertyTitle,
      category: escrow.category,
      cautionFee: escrow.cautionAmount,
      status: escrow.status,
      period: escrow.checkOutDate
        ? `Checkout: ${new Date(escrow.checkOutDate).toLocaleDateString()}`
        : 'Active Tenancy',
      refundWindow: escrow.category === 'Short-Let' ? '3-4 Hours post-checkout' : '2-3 Days post-checkout',
      canApplyRefund: escrow.status === 'Checked Out',
      isPending: escrow.status === 'Inspection Pending',
    }));

    return res.status(200).json({
      success: true,
      data: {
        balance: user.walletBalance || 0,
        pendingWithdrawal: user.pendingWithdrawal || 0,
        totalCautionFeeHeld,
        activeBookings: formattedBookings,
        bankAccounts: user.bankAccounts || [],
        transactions: (user.transactions || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      },
    });
  } catch (error) {
    console.error('Wallet Overview Error:', error);
    return res.status(500).json({ success: false, message: 'Server error loading wallet.' });
  }
};

// @desc    Fund Wallet (Manual Deposit — disabled in production except for SUPER_ADMIN)
// @route   POST /wallet/topup
// @access  Private
export const fundWallet = async (req, res) => {
  try {
    const manualTopupAllowed = process.env.ALLOW_MANUAL_TOPUP === 'true';
    if (!manualTopupAllowed && req.user?.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Direct manual wallet top-ups are disabled. Use a verified payment gateway.',
      });
    }

    const amountNum = Number(req.body?.amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return res.status(400).json({ success: false, message: 'Provide a valid positive top-up amount.' });
    }

    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: User authentication required.' });
    }

    const newTx = {
      txRef: generateTxRef(),
      title: 'Manual Wallet Deposit',
      category: 'Deposit',
      amount: amountNum,
      type: 'credit',
      status: 'Completed',
    };

    const user = await User.findByIdAndUpdate(
      userId,
      { $inc: { walletBalance: amountNum }, $push: { transactions: newTx } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Wallet funded successfully',
      data: {
        newBalance: user.walletBalance,
        transaction: user.transactions[user.transactions.length - 1],
      },
    });
  } catch (error) {
    console.error('Fund Wallet Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fund wallet.' });
  }
};
// @desc    Request a withdrawal (held until Finance marks it PAID)
// @route   POST /wallet/withdraw
// @access  Private
export const withdrawFunds = async (req, res) => {
  try {
    const { amount, bankAccount, pin } = req.body || {};
    const amountNum = Number(amount);

    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return res.status(400).json({ success: false, message: 'Provide a valid withdrawal amount.' });
    }

    const userId = req.user?._id || req.user?.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const bank = user.bankAccounts?.find((b) => `${b.bankName} - ${b.accountNumber}` === bankAccount);
    if (!bank) {
      return res.status(400).json({ success: false, message: 'Link and select a bank account first.' });
    }

    try {
      await verifyTransactionPin(User, userId, pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }

    const txRef = generateTxRef();

    const held = await User.findOneAndUpdate(
      {
        _id: userId,
        $expr: { $gte: [{ $subtract: ['$walletBalance', { $ifNull: ['$pendingWithdrawal', 0] }] }, amountNum] },
      },
      {
        $inc: { pendingWithdrawal: amountNum },
        $push: {
          transactions: {
            txRef,
            title: `Withdrawal Request (${bank.bankName})`,
            category: 'Bank Withdrawal',
            amount: amountNum,
            type: 'debit',
            status: 'Pending',
          },
        },
      },
      { new: true }
    );

    if (!held) {
      return res.status(400).json({ success: false, message: 'Amount exceeds your available balance.' });
    }

    try {
      await FinancePayoutRequest.create({
        requestId: txRef,
        streamId: 'user-wallet',
        streamTitle: 'User Wallet Withdrawal',
        beneficiaryModel: 'User',
        beneficiaryId: user._id,
        beneficiaryName: user.name,
        beneficiaryEmail: user.email,
        beneficiaryPhone: user.phone,
        bankName: bank.bankName,
        accountNumber: bank.accountNumber,
        accountDetails: `${bank.bankName} ${bank.accountNumber} (${bank.accountName})`,
        feeType: 'User Wallet Withdrawal',
        requestedAmount: amountNum,
        payableAmount: amountNum,
      });
    } catch (error) {
      await User.updateOne(
        { _id: userId },
        { $inc: { pendingWithdrawal: -amountNum }, $pull: { transactions: { txRef } } }
      );
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: 'Withdrawal request sent to Finance for approval.',
      data: { newBalance: held.walletBalance, pendingWithdrawal: held.pendingWithdrawal },
    });
  } catch (error) {
    console.error('Withdraw Funds Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit withdrawal.' });
  }
};

// @desc    Apply for Caution Refund
// @route   POST /wallet/refund-request
// @access  Private
// @desc    Apply for Caution Refund
// @route   POST /wallet/refund-request
// @access  Private
export const requestCautionRefund = async (req, res) => {
  try {
    const { bookingId, pin } = req.body || {};
    const userId = req.user?._id || req.user?.id;

    try {
      await verifyTransactionPin(User, userId, pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const escrow = (user.cautionEscrows || []).find(
      (item) => item.bookingId === bookingId || item._id.toString() === bookingId
    );

    if (!escrow) {
      return res.status(404).json({ success: false, message: 'Escrow booking record not found.' });
    }

    if (escrow.status !== 'Checked Out') {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply for refund for active or already processed tenancies.',
      });
    }

    escrow.status = 'Inspection Pending';
    escrow.refundRequestedAt = new Date();
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Refund inspection request submitted.',
    });
  } catch (error) {
    console.error('Refund Request Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit refund request.' });
  }
};