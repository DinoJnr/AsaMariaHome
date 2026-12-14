import Agent from '../../models/auth/Agent.model.js';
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
export const requestBankWithdrawal = async (req, res) => {
  try {
    const agentId = req.user.id;
    const { amount, bankAccountId } = req.body;

    const withdrawalAmount = Number(amount);
    if (!withdrawalAmount || withdrawalAmount <= 0) {
      return res.status(400).json({ message: 'Please provide a valid withdrawal amount.' });
    }

    const agent = await Agent.findById(agentId);
    if (!agent) {
      return res.status(404).json({ message: 'Agent account not found.' });
    }

    // Check unencumbered balance (available minus already-pending requests)
    const unencumberedBalance = (agent.availableBalance || 0) - (agent.pendingBalance || 0);
    if (withdrawalAmount > unencumberedBalance) {
      return res.status(400).json({
        message: `Requested amount exceeds withdrawable balance (₦${Math.max(0, unencumberedBalance).toLocaleString()}).`,
      });
    }

    // Use specified bank, primary bank, or allow request without bank for Finance verification
    const selectedBank =
      (bankAccountId && agent.bankAccounts?.id(bankAccountId)) ||
      agent.bankAccounts?.find((acc) => acc.isPrimary) ||
      agent.bankAccounts?.[0] ||
      null;

    const txRef = `AGT-WD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const bankName = selectedBank?.bankName || 'Account Not Linked';
    const accountNumber = selectedBank?.accountNumber || 'Pending Finance Setup';
    const accountDetails = selectedBank
      ? `${selectedBank.bankName} ••• ${selectedBank.accountNumber.slice(-4)} (${selectedBank.accountName})`
      : 'No bank linked yet — Finance confirmation required';

    // Hold amount in pendingBalance; DO NOT deduct availableBalance until Finance marks PAID
    agent.pendingBalance = (agent.pendingBalance || 0) + withdrawalAmount;

    const newTransaction = {
      txRef,
      title: selectedBank
        ? `Withdrawal Request (${selectedBank.bankName})`
        : 'Withdrawal Request (Awaiting Finance Approval)',
      category: 'Bank Withdrawal',
      amount: withdrawalAmount,
      type: 'debit',
      status: 'Pending',
      location: 'Finance Payout Queue',
      remarks: selectedBank
        ? `Sent to Finance Dashboard for payout to ${selectedBank.bankName} (${selectedBank.accountNumber})`
        : 'Submitted without linked bank account — awaiting Finance verification & settlement',
    };

    agent.transactions.unshift(newTransaction);
    await agent.save();

    // Create live permission request in the Finance Dashboard pipeline
    await FinancePayoutRequest.create({
      requestId: txRef,
      streamId: 'agent-fee',
      streamTitle: 'Agent Fee',
      beneficiaryModel: 'Agent',
      beneficiaryId: agent._id,
      beneficiaryName: agent.name,
      beneficiaryEmail: agent.email,
      beneficiaryPhone: agent.phone,
      specialtyOrAgency: agent.agencyName || 'Independent Agent',
      bankName,
      accountNumber,
      accountDetails,
      feeType: 'Agent Wallet Withdrawal',
      propertyRef: agent.agencyName || 'Agent Commission Balance',
      requestedAmount: withdrawalAmount,
      payableAmount: withdrawalAmount,
      stage: 'INITIATED',
      notes: selectedBank
        ? `Agent-initiated withdrawal to ${selectedBank.bankName} (${selectedBank.accountNumber})`
        : 'Agent-initiated withdrawal (No bank account linked on profile — verify account before paying)',
    });

    res.status(200).json({
      success: true,
      message: 'Withdrawal permission request sent to the Financial Dashboard for confirmation.',
      data: {
        availableBalance: agent.availableBalance,
        pendingBalance: agent.pendingBalance,
        totalRevenue: agent.totalRevenue,
        newTransaction: agent.transactions[0],
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting withdrawal request.', error: error.message });
  }
};