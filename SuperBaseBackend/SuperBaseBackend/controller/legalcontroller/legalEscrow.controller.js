import crypto from 'crypto';
import { LegalWithdrawal } from '../../models/legalmodel/LegalWithdrawal.model.js';
import { Directive } from '../../models/legalmodel/Directive.model.js';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { FinancePayoutRequest, PartnerFinanceWallet } from '../../models/finance/FinanceLedger.model.js';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import { runInTransaction } from '../../utils/withTransaction.js';
import { HttpError } from '../../utils/error.js';

// GET /escrow/legal/payout-overview
export const getLegalPayoutOverview = async (req, res) => {
  const counselId = req.user._id;

  const [counselDoc, directives, withdrawals] = await Promise.all([
    LegalCounsel.findById(counselId).select('-password'),
    Directive.find({ counsel: counselId }).lean(),
    LegalWithdrawal.find({ counsel: counselId }).sort({ createdAt: -1 }).lean(),
  ]);

  const completedDirectives = directives.filter((d) => d.status === 'COMPLETED');
  const activeDirectives = directives.filter((d) => d.status === 'IN_PROGRESS');

  let totalEarned = 0;
  completedDirectives.forEach((d) => {
    if (d.feeOffer?.type === 'FLAT') {
      totalEarned += Number(d.feeOffer.flatAmount || 0);
    } else if (d.feeOffer?.firmAmount) {
      totalEarned += Number(d.feeOffer.firmAmount || 0);
    }
  });

  let totalWithdrawn = 0;
  let pendingAdminApproval = 0;

  withdrawals.forEach((w) => {
    if (w.status === 'APPROVED_PAID') totalWithdrawn += w.amount;
    else if (w.status === 'AWAITING_ADMIN_APPROVAL') pendingAdminApproval += w.amount;
  });

  const availableForWithdrawal = Math.max(0, totalEarned - totalWithdrawn - pendingAdminApproval);

  await PartnerFinanceWallet.findOneAndUpdate(
    { partnerId: counselId },
    {
      $setOnInsert: { partnerModel: 'LegalCounsel' },
      $set: {
        availableBalance: availableForWithdrawal,
        totalPaidOut: totalWithdrawn,
      },
    },
    { upsert: true }
  );

  const legalJobs = directives.map((d) => {
    const isCompleted = d.status === 'COMPLETED';
    const feeInterest =
      d.feeOffer?.type === 'FLAT'
        ? d.feeOffer.flatAmount || 0
        : d.feeOffer?.firmAmount || 0;

    return {
      jobId: d.directiveId || d._id,
      caseTitle: d.title,
      clientName: d.clientName || 'Client',
      legalFeeInterest: `₦${Number(feeInterest).toLocaleString('en-NG')}`,
      jobStatus: d.status,
      payoutStatus: isCompleted ? 'AVAILABLE' : 'LOCKED',
      completionDate: d.deliveredAt
        ? new Date(d.deliveredAt).toLocaleDateString('en-NG')
        : 'In Progress',
    };
  });

  const payoutRequests = withdrawals.map((w) => ({
    requestId: w.requestId,
    amount: `₦${Number(w.amount).toLocaleString('en-NG')}`,
    bankDetails: `${w.bankDetails.bankName} • ${w.bankDetails.accountNumber}`,
    requestedDate: new Date(w.createdAt).toLocaleDateString('en-NG'),
    status: w.status,
    note: w.note,
  }));

  const savedBanks =
    Array.isArray(counselDoc?.bankAccounts) && counselDoc.bankAccounts.length > 0
      ? counselDoc.bankAccounts
      : counselDoc?.bankName && counselDoc?.accountNumber
      ? [
          {
            _id: 'primary-legal-bank',
            bankName: counselDoc.bankName,
            accountNumber: counselDoc.accountNumber,
            accountName: counselDoc.accountName || counselDoc.name || '',
            isPrimary: true,
          },
        ]
      : [];

  return res.json({
    success: true,
    data: {
      metrics: {
        availableForWithdrawalRaw: availableForWithdrawal,
        availableForWithdrawal: `₦${availableForWithdrawal.toLocaleString('en-NG')}`,
        pendingAdminApproval: `₦${pendingAdminApproval.toLocaleString('en-NG')}`,
        totalWithdrawn: `₦${totalWithdrawn.toLocaleString('en-NG')}`,
        completedLegalJobs: completedDirectives.length,
        activeEscrowJobs: activeDirectives.length,
      },
      bankAccounts: savedBanks,
      legalJobs,
      payoutRequests,
    },
  });
};

// POST /escrow/legal/withdraw
export const requestLegalWithdrawal = async (req, res) => {
  const counselId = req.user._id;
  const { amount, bankName, accountNumber, accountName, pin } = req.body || {};

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new HttpError(400, 'Please enter a valid withdrawal amount.');
  }

  if (!bankName || !accountNumber || !accountName) {
    throw new HttpError(400, 'Bank name, account number, and account name are required.');
  }

  let counselDoc;
  try {
    counselDoc = await verifyTransactionPin(LegalCounsel, counselId, pin);
  } catch (error) {
    return pinErrorResponse(res, error);
  }

  const requestId = `REQ-LEG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const withdrawal = await runInTransaction(async (session) => {
    const directives = await Directive.find({ counsel: counselId, status: 'COMPLETED' })
      .session(session)
      .lean();
    let totalEarned = 0;
    directives.forEach((d) => {
      if (d.feeOffer?.type === 'FLAT') totalEarned += Number(d.feeOffer.flatAmount || 0);
      else if (d.feeOffer?.firmAmount) totalEarned += Number(d.feeOffer.firmAmount || 0);
    });

    const withdrawals = await LegalWithdrawal.find({ counsel: counselId })
      .session(session)
      .lean();
    let totalDeductions = 0;
    withdrawals.forEach((w) => {
      if (w.status === 'APPROVED_PAID' || w.status === 'AWAITING_ADMIN_APPROVAL') {
        totalDeductions += w.amount;
      }
    });

    const availableBalance = totalEarned - totalDeductions;
    if (numericAmount > availableBalance) {
      throw new HttpError(
        400,
        `Insufficient available balance (₦${availableBalance.toLocaleString('en-NG')}).`
      );
    }

    const [createdWithdrawal] = await LegalWithdrawal.create(
      [
        {
          counsel: counselId,
          requestId,
          amount: numericAmount,
          bankDetails: { bankName, accountNumber, accountName },
          status: 'AWAITING_ADMIN_APPROVAL',
        },
      ],
      { session }
    );

    await PartnerFinanceWallet.findOneAndUpdate(
      { partnerId: counselId },
      {
        $setOnInsert: { partnerModel: 'LegalCounsel' },
        $set: {
          bankName,
          accountNumber,
          accountName,
          availableBalance: Math.max(0, availableBalance - numericAmount),
        },
      },
      { upsert: true, session }
    );

    await FinancePayoutRequest.create(
      [
        {
          requestId,
          streamId: 'legal-fee',
          streamTitle: 'Legal Fee',
          beneficiaryModel: 'LegalCounsel',
          beneficiaryId: counselId,
          beneficiaryName: counselDoc.firmName || `${counselDoc.name} Chambers`,
          beneficiaryEmail: counselDoc.email,
          beneficiaryPhone: counselDoc.phone,
          beneficiaryCode: counselDoc.legalRollNumber || '',
          bankName,
          accountNumber,
          accountDetails: `${bankName} ••• ${accountNumber.slice(-4)} (${accountName})`,
          feeType: 'Solicitor Retainer & Legal Fee Payout',
          propertyRef: `Completed Briefs (${directives.length} Cases)`,
          requestedAmount: numericAmount,
          payableAmount: numericAmount,
          stage: 'INITIATED',
          notes: `Legal Partner Withdrawal (${accountName} - ${bankName} ${accountNumber})`,
        },
      ],
      { session }
    );

    return createdWithdrawal;
  });

  return res.status(201).json({
    success: true,
    message: 'Withdrawal request submitted for finance authorization.',
    withdrawal,
  });
};