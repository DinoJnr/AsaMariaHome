import crypto from 'crypto';
import Agent from '../../models/auth/Agent.model.js';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import { FinancePayoutRequest } from '../../models/finance/FinanceLedger.model.js';

// GET /api/agentw/wallet - Fetch agent summary, balances, primary bank, & transaction history
export const getAgentWalletDetails = async (req, res) => {
  try {
    const agentId = req.user.id;

    const agent = await Agent.findById(agentId)
      .select('availableBalance pendingBalance totalRevenue transactions bankAccounts')
      .lean();

    if (!agent) {
      return res.status(404).json({ message: 'Agent account not found.' });
    }

    const primaryBank =
      agent.bankAccounts?.find((acc) => acc.isPrimary) || agent.bankAccounts?.[0] || null;

    res.status(200).json({
      success: true,
      data: {
        balances: {
          availableBalance: agent.availableBalance || 0,
          pendingBalance: agent.pendingBalance || 0,
          totalRevenue: agent.totalRevenue || 0,
        },
        bankAccounts: (agent.bankAccounts || []).map((acc) => ({
          _id: acc._id,
          bankName: acc.bankName,
          accountNumber: acc.accountNumber,
          accountName: acc.accountName,
          isPrimary: Boolean(acc.isPrimary),
        })),
        primaryBank: primaryBank
          ? {
              _id: primaryBank._id,
              bankName: primaryBank.bankName,
              accountNumber: primaryBank.accountNumber,
              accountName: primaryBank.accountName,
            }
          : null,
        transactions: agent.transactions || [],
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching wallet details.', error: error.message });
  }
};

// POST /api/agentw/wallet/withdraw - Send withdrawal permission request to Finance Dashboard
// Requires: amount, bankAccountId (one of the agent's saved accounts) and the transaction PIN.
export const requestBankWithdrawal = async (req, res) => {
  try {
    const agentId = req.user._id || req.user.id;
    const { amount, bankAccountId, pin } = req.body;

    const withdrawalAmount = Number(amount);
    if (!Number.isFinite(withdrawalAmount) || withdrawalAmount <= 0) {
      return res.status(400).json({ message: 'Please provide a valid withdrawal amount.' });
    }

    // 1) PIN first. Nothing else happens until it is correct.
    await verifyTransactionPin(Agent, agentId, pin);

    const agent = await Agent.findById(agentId);
    if (!agent) {
      return res.status(404).json({ message: 'Agent account not found.' });
    }

    // 2) The payout can only go to one of the agent's own saved accounts (no silent fallback)
    let selectedBank = null;
    try {
      selectedBank = bankAccountId ? agent.bankAccounts?.id(bankAccountId) : null;
    } catch {
      selectedBank = null;
    }
    if (!selectedBank) {
      return res.status(400).json({ message: 'Choose one of your saved bank accounts for this payout.' });
    }

    // 3) Reserve the funds in ONE atomic step so two quick requests cannot both pass the balance check
    const reserved = await Agent.findOneAndUpdate(
      {
        _id: agentId,
        $expr: {
          $gte: [
            { $subtract: [{ $ifNull: ['$availableBalance', 0] }, { $ifNull: ['$pendingBalance', 0] }] },
            withdrawalAmount,
          ],
        },
      },
      { $inc: { pendingBalance: withdrawalAmount } },
      { new: true }
    );

    if (!reserved) {
      const unencumberedBalance = (agent.availableBalance || 0) - (agent.pendingBalance || 0);
      return res.status(400).json({
        message: `Requested amount exceeds withdrawable balance (₦${Math.max(0, unencumberedBalance).toLocaleString()}).`,
      });
    }

    const txRef = `AGT-WD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const accountDetails = `${selectedBank.bankName} ••• ${selectedBank.accountNumber.slice(-4)} (${selectedBank.accountName})`;

    const newTransaction = {
      txRef,
      title: `Withdrawal Request (${selectedBank.bankName})`,
      category: 'Bank Withdrawal',
      amount: withdrawalAmount,
      type: 'debit',
      status: 'Pending',
      location: 'Finance Payout Queue',
      remarks: `Sent to Finance Dashboard for payout to ${selectedBank.bankName} (${selectedBank.accountNumber})`,
    };

    try {
      // Hold amount in pendingBalance; availableBalance is only reduced when Finance marks PAID
      reserved.transactions.unshift(newTransaction);
      await reserved.save();

      // Create live permission request in the Finance Dashboard pipeline
      await FinancePayoutRequest.create({
        requestId: txRef,
        streamId: 'agent-fee',
        streamTitle: 'Agent Fee',
        beneficiaryModel: 'Agent',
        beneficiaryId: reserved._id,
        beneficiaryName: reserved.name,
        beneficiaryEmail: reserved.email,
        beneficiaryPhone: reserved.phone,
        specialtyOrAgency: reserved.agencyName || 'Independent Agent',
        bankName: selectedBank.bankName,
        accountNumber: selectedBank.accountNumber,
        accountDetails,
        feeType: 'Agent Wallet Withdrawal',
        propertyRef: reserved.agencyName || 'Agent Commission Balance',
        requestedAmount: withdrawalAmount,
        payableAmount: withdrawalAmount,
        stage: 'INITIATED',
        notes: `Agent-initiated withdrawal to ${selectedBank.bankName} (${selectedBank.accountNumber}), confirmed with transaction PIN`,
      });
    } catch (innerError) {
      // Put the held amount back so the agent is never stuck with money on hold
      await Agent.updateOne(
        { _id: agentId },
        { $inc: { pendingBalance: -withdrawalAmount }, $pull: { transactions: { txRef } } }
      );
      throw innerError;
    }

    return res.status(200).json({
      success: true,
      message: 'Withdrawal permission request sent to the Financial Dashboard for confirmation.',
      data: {
        availableBalance: reserved.availableBalance,
        pendingBalance: reserved.pendingBalance,
        totalRevenue: reserved.totalRevenue,
        newTransaction: reserved.transactions[0],
      },
    });
  } catch (error) {
    if (error.isPinError) return pinErrorResponse(res, error);
    return res.status(500).json({ message: 'Error submitting withdrawal request.', error: error.message });
  }
};