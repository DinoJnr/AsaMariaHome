import { LegalWithdrawal } from '../../models/legalmodel/LegalWithdrawal.model.js';
import { Directive } from '../../models/legalmodel/Directive.model.js';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { FinancePayoutRequest, PartnerFinanceWallet } from '../../models/finance/FinanceLedger.model.js';
import { HttpError } from '../../utils/error.js';

// GET /escrow/legal/payout-overview
export const getLegalPayoutOverview = async (req, res) => {
  const counselId = req.user._id;

  // 1. Fetch all directives assigned to counsel
  const directives = await Directive.find({ counsel: counselId }).lean();

  // 2. Compute completed legal jobs and total earned fees
  const completedDirectives = directives.filter((d) => d.status === 'COMPLETED');
  const activeDirectives = directives.filter((d) => d.status === 'IN_PROGRESS');

  const completedLegalJobs = completedDirectives.length;
  const activeEscrowJobs = activeDirectives.length;

  let totalEarned = 0;
  completedDirectives.forEach((d) => {
    if (d.feeOffer?.type === 'FLAT') {
      totalEarned += Number(d.feeOffer.flatAmount || 0);
    } else if (d.feeOffer?.firmAmount) {
      totalEarned += Number(d.feeOffer.firmAmount || 0);
    }
  });

  // 3. Fetch all withdrawal requests for this counsel
  const withdrawals = await LegalWithdrawal.find({ counsel: counselId }).sort({ createdAt: -1 }).lean();

  let totalWithdrawn = 0;
  let pendingAdminApproval = 0;

  withdrawals.forEach((w) => {
    if (w.status === 'APPROVED_PAID') {
      totalWithdrawn += w.amount;
    } else if (w.status === 'AWAITING_ADMIN_APPROVAL') {
      pendingAdminApproval += w.amount;
    }
  });

  const availableForWithdrawal = Math.max(0, totalEarned - totalWithdrawn - pendingAdminApproval);

  // Sync PartnerFinanceWallet balance with earned directives if wallet exists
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

  // 4. Format jobs list for table
  const legalJobs = directives.map((d) => {
    const isCompleted = d.status === 'COMPLETED';
    let feeInterest = 0;
    if (d.feeOffer?.type === 'FLAT') feeInterest = d.feeOffer.flatAmount || 0;
    else feeInterest = d.feeOffer?.firmAmount || 0;

    return {
      jobId: d.directiveId || d._id,
      caseTitle: d.title,
      clientName: d.clientName || 'Client',
      legalFeeInterest: `₦${Number(feeInterest).toLocaleString('en-NG')}`,
      jobStatus: d.status,
      payoutStatus: isCompleted ? 'AVAILABLE' : 'LOCKED',
      completionDate: d.deliveredAt ? new Date(d.deliveredAt).toLocaleDateString('en-NG') : 'In Progress',
    };
  });

  // 5. Format withdrawal logs
  const payoutRequests = withdrawals.map((w) => ({
    requestId: w.requestId,
    amount: `₦${Number(w.amount).toLocaleString('en-NG')}`,
    bankDetails: `${w.bankDetails.bankName} • ${w.bankDetails.accountNumber}`,
    requestedDate: new Date(w.createdAt).toLocaleDateString('en-NG'),
    status: w.status,
    note: w.note,
  }));

  res.json({
    success: true,
    data: {
      metrics: {
        availableForWithdrawalRaw: availableForWithdrawal,
        availableForWithdrawal: `₦${availableForWithdrawal.toLocaleString('en-NG')}`,
        pendingAdminApproval: `₦${pendingAdminApproval.toLocaleString('en-NG')}`,
        totalWithdrawn: `₦${totalWithdrawn.toLocaleString('en-NG')}`,
        completedLegalJobs,
        activeEscrowJobs,
      },
      legalJobs,
      payoutRequests,
    },
  });
};

// POST /escrow/legal/withdraw
export const requestLegalWithdrawal = async (req, res) => {
  const counselId = req.user._id;
  const { amount, bankName, accountNumber, accountName } = req.body;

  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    throw new HttpError(400, 'Please enter a valid withdrawal amount.');
  }

  if (!bankName || !accountNumber || !accountName) {
    throw new HttpError(400, 'Bank name, account number, and account name are required.');
  }

  const counselDoc = await LegalCounsel.findById(counselId);
  if (!counselDoc) {
    throw new HttpError(404, 'Legal counsel profile not found.');
  }

  // Check available balance
  const directives = await Directive.find({ counsel: counselId, status: 'COMPLETED' }).lean();
  let totalEarned = 0;
  directives.forEach((d) => {
    if (d.feeOffer?.type === 'FLAT') totalEarned += Number(d.feeOffer.flatAmount || 0);
    else if (d.feeOffer?.firmAmount) totalEarned += Number(d.feeOffer.firmAmount || 0);
  });

  const withdrawals = await LegalWithdrawal.find({ counsel: counselId }).lean();
  let totalDeductions = 0;
  withdrawals.forEach((w) => {
    if (w.status === 'APPROVED_PAID' || w.status === 'AWAITING_ADMIN_APPROVAL') {
      totalDeductions += w.amount;
    }
  });

  const availableBalance = totalEarned - totalDeductions;
  if (numericAmount > availableBalance) {
    throw new HttpError(400, `Insufficient available balance (₦${availableBalance.toLocaleString('en-NG')}).`);
  }

  const requestId = `REQ-LEG-${Math.floor(1000 + Math.random() * 9000)}`;

  // 1. Save LegalWithdrawal record
  const withdrawal = await LegalWithdrawal.create({
    counsel: counselId,
    requestId,
    amount: numericAmount,
    bankDetails: { bankName, accountNumber, accountName },
    status: 'AWAITING_ADMIN_APPROVAL',
  });

  // 2. Update PartnerFinanceWallet bank details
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
    { upsert: true }
  );

  // 3. Route directly to Finance Portal Queue (FinancePayoutRequest)
  await FinancePayoutRequest.create({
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
  });

  res.status(201).json({
    success: true,
    message: 'Withdrawal request submitted for finance authorization.',
    withdrawal,
  });
};