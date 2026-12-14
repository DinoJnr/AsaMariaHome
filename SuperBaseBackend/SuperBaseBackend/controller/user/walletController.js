import User from '../../models/auth/User.model.js';

// High-precision transaction ref generator
const generateTxRef = () => `TXN-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;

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
      'walletBalance cautionEscrows transactions bankAccounts'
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
      isPending: escrow.status === 'Inspection Pending'
    }));

    res.status(200).json({
      success: true,
      data: {
        balance: user.walletBalance || 0,
        totalCautionFeeHeld,
        activeBookings: formattedBookings,
        bankAccounts: user.bankAccounts || [],
        transactions: (user.transactions || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      }
    });
  } catch (error) {
    console.error('Wallet Overview Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error loading wallet.' });
  }
};

// @desc    Fund Wallet (Deposit)
// @route   POST /wallet/topup
// @access  Private
export const fundWallet = async (req, res) => {
  try {
    const { amount } = req.body;
    const amountNum = Number(amount);

    if (!amountNum || isNaN(amountNum) || amountNum <= 0) {
      return res.status(400).json({ success: false, message: 'Provide a valid positive top-up amount' });
    }

    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: User authentication required.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    // Update wallet balance
    user.walletBalance = (user.walletBalance || 0) + amountNum;

    // Push new transaction into user's embedded array
    const newTx = {
      txRef: generateTxRef(),
      title: 'Manual Wallet Deposit',
      category: 'Deposit',
      amount: amountNum,
      type: 'credit',
      status: 'Completed'
    };

    user.transactions.push(newTx);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Wallet funded successfully',
      data: {
        newBalance: user.walletBalance,
        transaction: user.transactions[user.transactions.length - 1]
      }
    });
  } catch (error) {
    console.error('Fund Wallet Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fund wallet.' });
  }
};

// @desc    Withdraw Funds
// @route   POST /wallet/withdraw
// @access  Private
export const withdrawFunds = async (req, res) => {
  try {
    const { amount, bankAccount } = req.body;
    const amountNum = Number(amount);

    if (!amountNum || isNaN(amountNum) || amountNum <= 0) {
      return res.status(400).json({ success: false, message: 'Provide a valid withdrawal amount' });
    }

    const userId = req.user?._id || req.user?.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if ((user.walletBalance || 0) < amountNum) {
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance' });
    }

    user.walletBalance -= amountNum;

    const bankTitle = bankAccount ? bankAccount.split('-')[0].trim() : 'Bank Account';

    user.transactions.push({
      txRef: generateTxRef(),
      title: `Withdrawal to ${bankTitle}`,
      category: 'Bank Withdrawal',
      amount: amountNum,
      type: 'debit',
      status: 'Completed'
    });

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Withdrawal processed successfully',
      data: {
        newBalance: user.walletBalance
      }
    });
  } catch (error) {
    console.error('Withdraw Funds Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to process withdrawal.' });
  }
};

// @desc    Apply for Caution Refund
// @route   POST /wallet/refund-request
// @access  Private
export const requestCautionRefund = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const userId = req.user?._id || req.user?.id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const escrow = (user.cautionEscrows || []).find(
      (item) => item.bookingId === bookingId || item._id.toString() === bookingId
    );

    if (!escrow) {
      return res.status(404).json({ success: false, message: 'Escrow booking record not found' });
    }

    if (escrow.status !== 'Checked Out') {
      return res.status(400).json({ success: false, message: 'Cannot apply for refund for active or already processed tenancies' });
    }

    escrow.status = 'Inspection Pending';
    escrow.refundRequestedAt = new Date();

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Refund inspection request submitted'
    });
  } catch (error) {
    console.error('Refund Request Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to submit refund request.' });
  }
};