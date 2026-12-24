import bcrypt from 'bcryptjs';
import {SuperBaseWorker} from '../../models/superbaseadmin/SuperBaseWorker.model.js'; // adjust path if different
import User from '../../models/auth/User.model.js';
import Agent from '../../models/auth/Agent.model.js';
import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { Workforce } from '../../models/auth/Workforce.model.js';
import { ConstructionPartner } from '../../models/construction/ConstructionPartner.model.js';
import { LegalWithdrawal } from '../../models/legalmodel/LegalWithdrawal.model.js';
import { Directive } from '../../models/legalmodel/Directive.model.js';
import { MaintenanceTicket } from '../../models/maintenance/MaintenanceTicket.model.js';
import Property from '../../models/agent/Property.model.js';
import Activity from '../../models/user/Activity.model.js';
import BuildProject from '../../models/build/BuildProject.model.js';
import {
  FinancePayoutRequest,
  PartnerFinanceWallet,
  OutwardTransaction,
} from '../../models/finance/FinanceLedger.model.js';
import crypto from 'crypto';
import { getPartnerBalances, syncConstructionPartnerWallet, withPartnerLock } from '../../services/constructionBalance.js';

const STREAM_METADATA = {
  'agent-fee': { title: 'Agent Fee', path: '/financials/agent-fee', model: 'Agent' },
  'legal-fee': { title: 'Legal Fee', path: '/financials/legal-fee', model: 'LegalCounsel' },
  'fieldwork-force': { title: 'Fieldwork Force Fee', path: '/financials/fieldwork-force', model: 'Workforce' },
  'construction-fee': { title: 'Construction Fee', path: '/financials/construction-fee', model: 'ConstructionPartner' },
  'caution-refund': { title: 'Caution Refund Fee', path: '/financials/caution-refund', model: 'User' },
};

const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const shortRef = () => crypto.randomUUID().split('-')[0].toUpperCase();

// Verify logged-in staff member's 4-digit Transaction PIN
async function verifyStaffPin(req, res) {
  const pin = String(req.body?.transactionPin || '').trim();
  if (!/^\d{4}$/.test(pin)) {
    res.status(400).json({
      success: false,
      message: 'Please enter your valid 4-digit Transaction PIN.',
    });
    return false;
  }

  const staff = await SuperBaseWorker.findOne({
    $or: [
      ...(req.user?._id ? [{ _id: req.user._id }] : []),
      ...(req.user?.email ? [{ companyEmail: req.user.email.toLowerCase() }] : []),
    ],
  }).select('+transactionPin');

  if (!staff || !staff.transactionPin) {
    res.status(400).json({
      success: false,
      message: 'No Transaction PIN is set for your account. Set one in Super Base Access Control first.',
    });
    return false;
  }

  const isMatch = await bcrypt.compare(pin, staff.transactionPin);
  if (!isMatch) {
    res.status(403).json({
      success: false,
      message: 'Incorrect Transaction PIN. Please try again.',
    });
    return false;
  }

  return true;
}

// Helper: Sync any pending Agent withdrawal transactions into FinancePayoutRequest
async function syncPendingAgentWithdrawals() {
  const agentsWithPending = await Agent.find({
    'transactions.category': 'Bank Withdrawal',
    'transactions.status': 'Pending',
  });

  for (const agent of agentsWithPending) {
    const pendingTxns = (agent.transactions || []).filter(
      (t) => t.category === 'Bank Withdrawal' && t.status === 'Pending'
    );

    const primaryBank =
      agent.bankAccounts?.find((b) => b.isPrimary) || agent.bankAccounts?.[0] || null;

    for (const txn of pendingTxns) {
      const exists = await FinancePayoutRequest.findOne({ requestId: txn.txRef });
      if (!exists) {
        await FinancePayoutRequest.create({
          requestId: txn.txRef,
          streamId: 'agent-fee',
          streamTitle: 'Agent Fee',
          beneficiaryModel: 'Agent',
          beneficiaryId: agent._id,
          beneficiaryName: agent.name,
          beneficiaryEmail: agent.email,
          beneficiaryPhone: agent.phone,
          specialtyOrAgency: agent.agencyName || 'Independent Agent',
          bankName: primaryBank?.bankName || 'Account Not Linked',
          accountNumber: primaryBank?.accountNumber || 'Pending Finance Setup',
          accountDetails: primaryBank
            ? `${primaryBank.bankName} ••• ${primaryBank.accountNumber.slice(-4)}`
            : 'No bank linked yet — Finance confirmation required',
          feeType: 'Agent Wallet Withdrawal',
          propertyRef: agent.agencyName || 'Agent Commission Balance',
          requestedAmount: txn.amount,
          payableAmount: txn.amount,
          stage: 'INITIATED',
          notes: txn.remarks || txn.title || 'Agent withdrawal permission request',
        });
      }
    }
  }
}

// Helper: Sync any pending LegalWithdrawal records into FinancePayoutRequest
async function syncPendingLegalWithdrawals() {
  const pendingLegal = await LegalWithdrawal.find({
    status: 'AWAITING_ADMIN_APPROVAL',
  }).populate('counsel');

  for (const lw of pendingLegal) {
    if (!lw.counsel) continue;
    const exists = await FinancePayoutRequest.findOne({ requestId: lw.requestId });
    if (!exists) {
      await FinancePayoutRequest.create({
        requestId: lw.requestId,
        streamId: 'legal-fee',
        streamTitle: 'Legal Fee',
        beneficiaryModel: 'LegalCounsel',
        beneficiaryId: lw.counsel._id,
        beneficiaryName: lw.counsel.firmName || `${lw.counsel.name} Chambers`,
        beneficiaryEmail: lw.counsel.email,
        beneficiaryPhone: lw.counsel.phone,
        beneficiaryCode: lw.counsel.legalRollNumber || '',
        bankName: lw.bankDetails?.bankName || 'Not Provided',
        accountNumber: lw.bankDetails?.accountNumber || 'N/A',
        accountDetails: `${lw.bankDetails?.bankName || ''} ••• ${(lw.bankDetails?.accountNumber || '').slice(-4)} (${lw.bankDetails?.accountName || ''})`,
        feeType: 'Solicitor Retainer & Legal Fee Payout',
        propertyRef: 'Legal Escrow Retainer',
        requestedAmount: lw.amount,
        payableAmount: lw.amount,
        stage: 'INITIATED',
        notes: lw.note || 'Routed to Finance Portal for payment authorization',
      });
    }
  }
}

// Helper: Ensure a PartnerFinanceWallet exists for LegalCounsel, Workforce, or ConstructionPartner
async function getOrCreatePartnerWallet(partnerModel, partnerDoc) {
  if (partnerModel === 'ConstructionPartner') {
    return (await syncConstructionPartnerWallet(partnerDoc._id, partnerDoc)).wallet;
  }

  let wallet = await PartnerFinanceWallet.findOne({ partnerId: partnerDoc._id });
  if (!wallet) {
    let seededAvailable = 0;
    if (partnerModel === 'LegalCounsel') {
      const paidLegalActs = await Activity.find({
        'lawyer.counsel': partnerDoc._id,
        legalFeeStatus: 'Paid',
      });
      seededAvailable = paidLegalActs.reduce((sum, a) => sum + (a.legalFee || 0), 0);
    }

    wallet = await PartnerFinanceWallet.create({
      partnerModel,
      partnerId: partnerDoc._id,
      availableBalance: seededAvailable,
      totalPaidOut: 0,
      bankName: partnerDoc.bankName || 'Partner Settlement Bank',
      accountNumber: partnerDoc.accountNumber || 'On File',
      accountName: partnerDoc.companyName || partnerDoc.firmName || partnerDoc.name,
    });
  }
  return wallet;
}

// Helper: Single source of truth for LegalCounsel live balance (matches Directive + LegalWithdrawal)
async function computeLegalFirmBalance(counselDoc, excludeRequestId = null) {
  const [wallet, directives, withdrawals] = await Promise.all([
    getOrCreatePartnerWallet('LegalCounsel', counselDoc),
    Directive.find({ counsel: counselDoc._id, status: 'COMPLETED' }).lean(),
    LegalWithdrawal.find({ counsel: counselDoc._id }).lean(),
  ]);

  const totalEarned = directives.reduce((sum, d) => {
    const amt = d.feeOffer?.type === 'FLAT' ? d.feeOffer.flatAmount : d.feeOffer?.firmAmount;
    return sum + Number(amt || 0);
  }, 0);

  const totalPaid = withdrawals
    .filter((w) => w.status === 'APPROVED_PAID')
    .reduce((sum, w) => sum + Number(w.amount || 0), 0);

  const pendingHold = withdrawals
    .filter(
      (w) =>
        w.status === 'AWAITING_ADMIN_APPROVAL' &&
        (!excludeRequestId || w.requestId !== excludeRequestId)
    )
    .reduce((sum, w) => sum + Number(w.amount || 0), 0);

  const liveAvailable =
    totalEarned > 0
      ? Math.max(0, totalEarned - totalPaid - pendingHold)
      : wallet.availableBalance;
  const livePaid = totalPaid > 0 ? totalPaid : wallet.totalPaidOut;

  return { wallet, totalEarned, totalPaid, pendingHold, liveAvailable, livePaid };
}

// ============================================================================
// 1. MASTER FINANCIAL DASHBOARD OVERVIEW
// ============================================================================
export const getFinancialDashboardOverview = async (req, res, next) => {
  try {
    await Promise.all([
      syncPendingAgentWithdrawals(),
      syncPendingLegalWithdrawals(),
    ]);

    const [
      agents,
      legalWallets,
      workforceWallets,
      constructionWallets,
      cautionActivities,
      withdrawals,
    ] = await Promise.all([
      Agent.find({}).select('availableBalance totalRevenue'),
      PartnerFinanceWallet.find({ partnerModel: 'LegalCounsel' }),
      PartnerFinanceWallet.find({ partnerModel: 'Workforce' }),
      PartnerFinanceWallet.find({ partnerModel: 'ConstructionPartner' }),
      Activity.find({ status: { $in: ['In Escrow', 'Active'] } }).select('cautionFee'),
      FinancePayoutRequest.find({}).sort({ createdAt: -1 }).limit(100),
    ]);

    const agentReserve = agents.reduce((s, a) => s + (a.availableBalance || 0), 0);
    const legalReserve = legalWallets.reduce((s, w) => s + (w.availableBalance || 0), 0);
    const workforceReserve = workforceWallets.reduce((s, w) => s + (w.availableBalance || 0), 0);
    const constructionReserve = constructionWallets.reduce((s, w) => s + (w.availableBalance || 0), 0);
    const cautionReserve = cautionActivities.reduce((s, a) => s + (a.cautionFee || 0), 0);

    const totalPendingEscrow =
      agentReserve + legalReserve + workforceReserve + constructionReserve + cautionReserve;

    const totalInitiatedAmount = withdrawals
      .filter((w) => w.stage === 'INITIATED')
      .reduce((s, w) => s + w.payableAmount, 0);

    const totalInProgressAmount = withdrawals
      .filter((w) => w.stage === 'IN_PROGRESS')
      .reduce((s, w) => s + w.payableAmount, 0);

    const totalClearedAmount = withdrawals
      .filter((w) => w.stage === 'PAID')
      .reduce((s, w) => s + w.payableAmount, 0);

    const streams = [
      {
        id: 'agent-fee',
        path: '/financials/agent-fee',
        title: 'Agent Fee',
        totalReserve: agentReserve,
        pendingCount: withdrawals.filter((w) => w.streamId === 'agent-fee' && w.stage !== 'PAID' && w.stage !== 'REJECTED').length,
      },
      {
        id: 'legal-fee',
        path: '/financials/legal-fee',
        title: 'Legal Fee',
        totalReserve: legalReserve,
        pendingCount: withdrawals.filter((w) => w.streamId === 'legal-fee' && w.stage !== 'PAID' && w.stage !== 'REJECTED').length,
      },
      {
        id: 'fieldwork-force',
        path: '/financials/fieldwork-force',
        title: 'Fieldwork Force Fee',
        totalReserve: workforceReserve,
        pendingCount: withdrawals.filter((w) => w.streamId === 'fieldwork-force' && w.stage !== 'PAID' && w.stage !== 'REJECTED').length,
      },
      {
        id: 'construction-fee',
        path: '/financials/construction-fee',
        title: 'Construction Fee',
        totalReserve: constructionReserve,
        pendingCount: withdrawals.filter((w) => w.streamId === 'construction-fee' && w.stage !== 'PAID' && w.stage !== 'REJECTED').length,
      },
      {
        id: 'caution-refund',
        path: '/financials/caution-refund',
        title: 'Caution Refund Fee',
        totalReserve: cautionReserve,
        pendingCount: withdrawals.filter((w) => w.streamId === 'caution-refund' && w.stage !== 'PAID' && w.stage !== 'REJECTED').length,
      },
    ];

    const formattedWithdrawals = withdrawals.map((w) => ({
      id: w.requestId,
      _id: w._id,
      streamId: w.streamId,
      path: STREAM_METADATA[w.streamId]?.path || '/finance/dashboard',
      streamTitle: w.streamTitle,
      beneficiary: w.beneficiaryName,
      accountDetails:
        w.accountDetails ||
        (w.bankName && w.accountNumber ? `${w.bankName} ••• ${w.accountNumber.slice(-4)}` : 'Bank On File'),
      amount: w.payableAmount,
      date: w.createdAt.toISOString().split('T')[0],
      stage: w.stage,
      notes: w.notes,
    }));

    return res.status(200).json({
      success: true,
      summary: {
        totalPendingEscrow,
        totalInitiatedAmount,
        totalInProgressAmount,
        totalClearedAmount,
      },
      streams,
      withdrawals: formattedWithdrawals,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 2. AGENT FEE STREAM LEDGER
// ============================================================================
export const getAgentFeeLedger = async (req, res, next) => {
  try {
    await syncPendingAgentWithdrawals();

    const [agents, requests] = await Promise.all([
      Agent.find({}).select('-password -transactionPin').sort({ createdAt: -1 }),
      FinancePayoutRequest.find({ streamId: 'agent-fee' }).sort({ createdAt: -1 }),
    ]);

    const agentAccounts = {};
    agents.forEach((a) => {
      const primaryBank = a.bankAccounts?.find((b) => b.isPrimary) || a.bankAccounts?.[0];
      agentAccounts[a._id.toString()] = {
        id: a._id.toString(),
        name: a.name,
        email: a.email,
        phone: a.phone,
        agencyName: a.agencyName || 'Independent Agent',
        bankName: primaryBank?.bankName || 'Not Linked',
        accountNumber: primaryBank?.accountNumber || 'N/A',
        totalPaidToAgent: a.totalRevenue || 0,
        totalAvailableBalance: a.availableBalance || 0,
        totalPendingBalance: a.pendingBalance || 0,
      };
    });

    const formattedRequests = requests.map((r) => ({
      id: r.requestId,
      _id: r._id,
      agentAccountId: r.beneficiaryId.toString(),
      type: r.feeType,
      property: r.propertyRef,
      requestedAmount: r.requestedAmount,
      date: r.createdAt.toISOString().split('T')[0],
      stage: r.stage,
      notes: r.notes,
    }));

    return res.status(200).json({
      success: true,
      agentAccounts,
      requests: formattedRequests,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 3. LEGAL FEE STREAM LEDGER
// ============================================================================
export const getLegalFeeLedger = async (req, res, next) => {
  try {
    await syncPendingLegalWithdrawals();

    const [counsels, requests] = await Promise.all([
      LegalCounsel.find({}).select('-password').sort({ createdAt: -1 }),
      FinancePayoutRequest.find({ streamId: 'legal-fee' }).sort({ createdAt: -1 }),
    ]);

    const legalSimProfiles = {};
    for (const c of counsels) {
      const { wallet, liveAvailable, livePaid } = await computeLegalFirmBalance(c);
      const idStr = c._id.toString();

      legalSimProfiles[idStr] = {
        id: idStr,
        iccid: `89234${idStr.slice(-12).toUpperCase()}`,
        msisdn: c.phone,
        lawFirmName: c.firmName || `${c.name} Chambers`,
        principalSolicitor: c.name,
        barCallNumber: c.legalRollNumber,
        firmCacReg: c.legalRollNumber,
        email: c.email,
        bankName: wallet.bankName,
        accountNumber: wallet.accountNumber,
        totalPaidToFirm: livePaid,
        totalAvailableBalance: liveAvailable,
      };
    }

    const formattedRequests = requests.map((r) => ({
      id: r.requestId,
      _id: r._id,
      legalSimId: r.beneficiaryId.toString(),
      feeType: r.feeType,
      propertyRef: r.propertyRef,
      requestedAmount: r.requestedAmount,
      date: r.createdAt.toISOString().split('T')[0],
      stage: r.stage,
      notes: r.notes,
    }));

    return res.status(200).json({
      success: true,
      legalSimProfiles,
      requests: formattedRequests,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 4. FIELDWORK FORCE (ARTISAN / MAINTENANCE) LEDGER
// ============================================================================
export const getFieldWorkforceLedger = async (req, res, next) => {
  try {
    const [workers, requests] = await Promise.all([
      Workforce.find({}).select('-password').sort({ createdAt: -1 }),
      FinancePayoutRequest.find({ streamId: 'fieldwork-force' }).sort({ createdAt: -1 }),
    ]);

    const workforceProfiles = {};
    for (const w of workers) {
      const wallet = await getOrCreatePartnerWallet('Workforce', w);
      const idStr = w._id.toString();
      workforceProfiles[idStr] = {
        id: idStr,
        iccid: `89234${idStr.slice(-12).toUpperCase()}`,
        msisdn: w.phone,
        contractorName: w.name,
        tradeSpecialty: w.serviceCategory,
        contractorCode: `FWF-${idStr.slice(-5).toUpperCase()}`,
        email: w.email,
        bankName: wallet.bankName,
        accountNumber: wallet.accountNumber,
        totalPaidToContractor: wallet.totalPaidOut,
        totalAvailableBalance: wallet.availableBalance,
      };
    }

    const formattedRequests = requests.map((r) => ({
      id: r.requestId,
      _id: r._id,
      workforceSimId: r.beneficiaryId.toString(),
      feeType: r.feeType,
      propertyRef: r.propertyRef,
      requestedAmount: r.requestedAmount,
      date: r.createdAt.toISOString().split('T')[0],
      stage: r.stage,
      notes: r.notes,
    }));

    return res.status(200).json({
      success: true,
      workforceProfiles,
      requests: formattedRequests,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 5. ASAMANKESE CONSTRUCTION FEE LEDGER (CONTRACTOR WALLETS)
// ============================================================================
export const getConstructionFeeLedger = async (req, res, next) => {
  try {
    const [partners, requests] = await Promise.all([
      ConstructionPartner.find({}).select('-password').sort({ createdAt: -1 }),
      FinancePayoutRequest.find({ streamId: 'construction-fee' }).sort({ createdAt: -1 }),
    ]);

    const constructionProfiles = {};
    for (const p of partners) {
      const { wallet, balances } = await syncConstructionPartnerWallet(p._id, p);
      const idStr = p._id.toString();

      constructionProfiles[idStr] = {
        id: idStr,
        iccid: `89234${idStr.slice(-12).toUpperCase()}`,
        msisdn: p.phone,
        firmName: p.companyName,
        tradeSpecialty: p.contactPerson,
        contractorCode: p.regNumber,
        email: p.email,
        bankName: p.bankName || wallet.bankName || 'Not Configured',
        accountNumber: p.accountNumber || wallet.accountNumber || 'N/A',
        accountName: p.accountName || wallet.accountName || p.companyName,
        totalPaidToContractor: wallet.totalPaidOut,
        totalAvailableBalance: balances.availableToInitiate,
        totalAwaitingApproval: balances.awaiting,
        totalUnpaidBalance: balances.unpaid,
      };
    }

    const formattedRequests = requests.map((r) => ({
      id: r.requestId,
      _id: r._id,
      constructionSimId: r.beneficiaryId.toString(),
      feeType: r.feeType,
      propertyRef: r.propertyRef,
      requestedAmount: r.requestedAmount,
      payableAmount: r.payableAmount,
      date: r.createdAt.toISOString().split('T')[0],
      stage: r.stage,
      notes: r.notes,
    }));

    return res.status(200).json({
      success: true,
      constructionProfiles,
      requests: formattedRequests,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 6. ACTIVE SITE CONSTRUCTION PAYOUTS (BASE COST + 12.5% MARKUP: 10% PARTNER / 2.5% PLATFORM)
// ============================================================================
export const getActiveConstructionProjects = async (req, res, next) => {
  try {
    const projects = await BuildProject.find({
      status: { $in: ['Accepted', 'Under Construction', 'Completed', 'Quotation Ready'] },
    })
      .populate('assignedPartner', 'companyName contactPerson phone email regNumber bankName accountNumber accountName')
      .populate('quotingPartner', 'companyName contactPerson phone email regNumber bankName accountNumber accountName')
      .sort({ updatedAt: -1 });

    const formatted = projects.map((p) => {
      const partner = p.assignedPartner || p.quotingPartner;
      const tierObj = p.tiers?.[p.selectedTier || 'medium'];
      const baseCost = tierObj?.directCost || p.evaluatedBudget || p.userBudget || 0;
      const feePct = Number(p.serviceChargePercent) || 12.5;
      const grandTotalWithFee = Math.round(baseCost * (1 + feePct / 100));

      const totalDeposited = Number(p.fundedAmount) || 0;
      const netSitePool = Math.round(totalDeposited / (1 + feePct / 100));
      const totalServiceCharge = Math.max(0, totalDeposited - netSitePool);
      const contractorFeeShare = Math.round(netSitePool * 0.10);
      const asamariaFeeShare = Math.max(0, totalServiceCharge - contractorFeeShare);
      const paidOut = Number(p.sitePaidAmount) || 0;
      const remainingUnpaidPool = Math.max(0, netSitePool - paidOut);

      return {
        _id: p._id,
        id: p.ticketId,
        projectName: p.title,
        serviceChargePercent: feePct,
        client: {
          name: p.clientName,
          email: p.clientEmail,
          phone: p.clientPhone || 'N/A',
          clientId: p.client?.toString().slice(-6).toUpperCase() || 'CLT',
        },
        firm: {
          name: partner?.companyName || 'Assigned Construction Partner',
          contactPerson: partner?.contactPerson || 'Lead Engineer',
          phone: partner?.phone || 'N/A',
          bankName: partner?.bankName || 'Partner Escrow Account',
          accountNumber: partner?.accountNumber || partner?.regNumber || 'Verified On File',
          accountName: partner?.accountName || partner?.companyName || 'Construction Partner',
        },
        baseProjectCost: baseCost,
        grandTotalWithFee,
        totalClientDeposited: totalDeposited,
        totalServiceCharge,
        contractorFeeShare,
        asamariaFeeShare,
        netSitePool,
        constructionPaidOutToSite: paidOut,
        remainingUnpaidPool,
      };
    });

    return res.status(200).json({
      success: true,
      projects: formatted,
    });
  } catch (error) {
    next(error);
  }
};

export const recordConstructionClientDeposit = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const { projectId } = req.params;
    const amount = Number(req.body.amount);
    const receiptRef =
      (req.body.receiptRef || req.body.paymentReference || '').trim() || `DEP-${shortRef()}`;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid deposit amount is required.' });
    }

    const filter = {
      $or: [{ ticketId: projectId }, ...(projectId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: projectId }] : [])],
    };

    const existing = await BuildProject.findOne(filter);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Build project not found.' });
    }

    const updateOps = {
      $inc: { fundedAmount: amount },
      $push: {
        transactions: {
          txId: `DEP-${shortRef()}`,
          receiptRef,
          amount,
          status: `Verified Finance Deposit (${req.user?.email || 'Finance'})`,
        },
      },
    };

    if (existing.status === 'Accepted' || existing.status === 'Quotation Ready') {
      updateOps.$set = { status: 'Under Construction' };
    }

    const project = await BuildProject.findByIdAndUpdate(existing._id, updateOps, { new: true });

    const partnerId = project.assignedPartner || project.quotingPartner;
    if (partnerId) {
      await syncConstructionPartnerWallet(partnerId);
    }

    return res.status(200).json({
      success: true,
      message: 'Client deposit recorded.',
      fundedAmount: project.fundedAmount,
    });
  } catch (error) {
    next(error);
  }
};

export const executeConstructionSiteWire = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const { projectId } = req.params;
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid wire amount is required.' });
    }

    const filter = {
      $or: [
        { ticketId: projectId },
        ...(projectId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: projectId }] : []),
      ],
    };

    const existingProject = await BuildProject.findOne(filter);
    if (!existingProject) {
      return res.status(404).json({ success: false, message: 'Build project not found.' });
    }

    const funded = Number(existingProject.fundedAmount) || 0;
    const alreadySettled = Number(existingProject.sitePaidAmount) || 0;
    const feePct = Number(existingProject.serviceChargePercent) || 12.5;
    const maxPayableSiteTotal = Math.round((funded / (1 + feePct / 100)) * 100) / 100;
    const netAvailable = Math.max(0, Math.round((maxPayableSiteTotal - alreadySettled) * 100) / 100);

    if (amount > netAvailable + 1) {
      return res.status(400).json({
        success: false,
        message: `Wire amount (₦${amount.toLocaleString()}) exceeds available net construction funds (₦${netAvailable.toLocaleString()}).`,
      });
    }

    const project = await BuildProject.findOneAndUpdate(
      {
        _id: existingProject._id,
        $or: [
          { sitePaidAmount: alreadySettled },
          ...(alreadySettled === 0 ? [{ sitePaidAmount: { $exists: false } }] : []),
        ],
      },
      { $inc: { sitePaidAmount: amount } },
      { returnDocument: 'after' }
    ).populate('assignedPartner');

    if (!project) {
      return res.status(409).json({
        success: false,
        message: 'Another wire disbursement was just processed for this project. Please refresh and try again.',
      });
    }

    await OutwardTransaction.create({
      txnId: `TXN-${shortRef()}`,
      propertyId: project.ticketId,
      propertyName: project.title,
      description: `Site Construction Disbursement Tranche (${project.ticketId})`,
      deductionType: 'DIRECT_DISBURSEMENT',
      providerName: project.assignedPartner?.companyName || 'Construction Contractor',
      providerGmail: project.assignedPartner?.email || 'contractor@asamaria.com',
      grossInvoice: amount,
      tenantDebitedTotal: amount,
      providerNetPaid: amount,
      platformFeeEarned: 0,
      status: 'COMPLETED',
    });

    return res.status(200).json({
      success: true,
      message: 'Construction site wire executed and recorded.',
      sitePaidAmount: project.sitePaidAmount,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 7. CAUTION FEE REFUNDS & VIRTUAL ACCOUNT ESCROW LEDGER
// ============================================================================
export const getCautionRefundLedger = async (req, res, next) => {
  try {
    const [activities, requests] = await Promise.all([
      Activity.find({ kind: { $in: ['Rental', 'Short-Let'] }, cautionFee: { $gt: 0 } })
        .populate('user', 'name email phone bankAccounts cautionEscrows')
        .sort({ createdAt: -1 }),
      FinancePayoutRequest.find({ streamId: 'caution-refund' }).sort({ createdAt: -1 }),
    ]);

    const clientProfiles = {};
    activities.forEach((act) => {
      if (!act.user) return;
      const u = act.user;
      const primaryBank = u.bankAccounts?.find((b) => b.isPrimary) || u.bankAccounts?.[0];
      const escrowSub = u.cautionEscrows?.find((e) => e.bookingId === act.activityId);

      const isExpired =
        act.status === 'Completed' ||
        escrowSub?.status === 'Checked Out' ||
        escrowSub?.status === 'Refunded';

      const alreadyWithdrawn = requests
        .filter((r) => r.beneficiaryId.toString() === u._id.toString() && r.stage === 'PAID')
        .reduce((s, r) => s + r.payableAmount, 0);

      clientProfiles[act.activityId] = {
        activityObjectId: act._id.toString(),
        clientId: u._id.toString(),
        clientName: u.name,
        email: u.email,
        phone: u.phone,
        propertyRented: act.title,
        virtualBankName: 'AsaMaria Escrow Vault',
        virtualAccountNumber: act.activityId,
        payoutBankName: primaryBank?.bankName || 'Tenant Bank On File',
        payoutAccountNumber: primaryBank?.accountNumber || 'Verified On File',
        rentExpiryDate: escrowSub?.checkOutDate
          ? new Date(escrowSub.checkOutDate).toISOString().split('T')[0]
          : act.updatedAt.toISOString().split('T')[0],
        isRentExpired: isExpired,
        totalCautionFeeDeposited: act.cautionFee,
        damagesDeducted: 0,
        availableCautionBalance: act.cautionFee,
        totalWithdrawnToBank: alreadyWithdrawn,
      };
    });

    const formattedRequests = requests.map((r) => ({
      id: r.requestId,
      _id: r._id,
      clientVaId: r.beneficiaryCode || r.beneficiaryId.toString(),
      rentalType: r.feeType,
      propertyRef: r.propertyRef,
      checkOutDate: r.createdAt.toISOString().split('T')[0],
      requestedAmount: r.requestedAmount,
      payableAmount: r.payableAmount,
      date: r.createdAt.toISOString().split('T')[0],
      stage: r.stage,
      notes: r.notes,
    }));

    return res.status(200).json({
      success: true,
      clientProfiles,
      requests: formattedRequests,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 8. UNIFIED PAYOUT CREATION & 3-STAGE WORKFLOW EXECUTION
// ============================================================================
const createPayout = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const {
      streamId,
      beneficiaryId,
      beneficiaryCode,
      accountDetails,
      feeType,
      propertyRef,
      requestedAmount,
      notes,
    } = req.body;

    const amount = Number(requestedAmount);
    if (!streamId || !STREAM_METADATA[streamId] || !amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid streamId and positive requestedAmount are required.',
      });
    }

    if (!beneficiaryId && !beneficiaryCode) {
      return res.status(400).json({
        success: false,
        message: 'A valid beneficiaryId or beneficiaryCode is required to create a payout request.',
      });
    }

    const meta = STREAM_METADATA[streamId];
    let targetId = beneficiaryId;
    let resolvedName = '';
    let resolvedEmail = '';
    let resolvedPhone = '';
    let resolvedCode = beneficiaryCode || '';
    let bankName = '';
    let accountNumber = '';

    if (streamId === 'agent-fee') {
      const agent = await Agent.findById(beneficiaryId);
      if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });
      if (amount > (agent.availableBalance || 0)) {
        return res.status(400).json({ success: false, message: 'Requested amount exceeds agent available balance.' });
      }
      const bank = agent.bankAccounts?.find((b) => b.isPrimary) || agent.bankAccounts?.[0];
      resolvedName = agent.name;
      resolvedEmail = agent.email;
      resolvedPhone = agent.phone;
      bankName = bank?.bankName || '';
      accountNumber = bank?.accountNumber || '';
    } else if (streamId === 'legal-fee') {
      const counsel = await LegalCounsel.findById(beneficiaryId);
      if (!counsel) return res.status(404).json({ success: false, message: 'Law firm not found.' });
      const { wallet, liveAvailable } = await computeLegalFirmBalance(counsel);
      if (amount > liveAvailable) {
        return res.status(400).json({
          success: false,
          message: `Requested amount exceeds law firm balance (Available: ₦${liveAvailable.toLocaleString()}).`,
        });
      }
      resolvedName = counsel.firmName || counsel.name;
      resolvedEmail = counsel.email;
      resolvedPhone = counsel.phone;
      bankName = wallet.bankName;
      accountNumber = wallet.accountNumber;
    } else if (streamId === 'fieldwork-force') {
      const worker = await Workforce.findById(beneficiaryId);
      if (!worker) return res.status(404).json({ success: false, message: 'Workforce contractor not found.' });
      const wallet = await getOrCreatePartnerWallet('Workforce', worker);
      if (amount > (wallet.availableBalance || 0)) {
        return res.status(400).json({ success: false, message: 'Requested amount exceeds contractor balance.' });
      }
      resolvedName = worker.name;
      resolvedEmail = worker.email;
      resolvedPhone = worker.phone;
      bankName = wallet.bankName;
      accountNumber = wallet.accountNumber;
    } else if (streamId === 'construction-fee') {
      const partner = await ConstructionPartner.findById(beneficiaryId);
      if (!partner) return res.status(404).json({ success: false, message: 'Construction partner not found.' });
      const { wallet, balances } = await syncConstructionPartnerWallet(partner._id, partner);
      if (amount > balances.availableToInitiate) {
        return res.status(400).json({
          success: false,
          message: `Only ₦${balances.availableToInitiate.toLocaleString()} is available to initiate (₦${balances.awaiting.toLocaleString()} already awaiting approval).`,
        });
      }
      resolvedName = partner.companyName;
      resolvedEmail = partner.email;
      resolvedPhone = partner.phone;
      bankName = wallet.bankName;
      accountNumber = wallet.accountNumber;
    } else if (streamId === 'caution-refund') {
      const activity = await Activity.findOne({ activityId: beneficiaryCode }).populate('user');
      if (!activity || !activity.user) {
        return res.status(404).json({ success: false, message: 'Caution escrow activity not found.' });
      }
      if (amount > (activity.cautionFee || 0)) {
        return res.status(400).json({ success: false, message: 'Requested withdrawal exceeds available caution balance.' });
      }
      const bank = activity.user.bankAccounts?.find((b) => b.isPrimary) || activity.user.bankAccounts?.[0];
      targetId = activity.user._id;
      resolvedName = activity.user.name;
      resolvedEmail = activity.user.email;
      resolvedPhone = activity.user.phone;
      resolvedCode = activity.activityId;
      bankName = bank?.bankName || '';
      accountNumber = bank?.accountNumber || '';
    }

    const prefixMap = {
      'agent-fee': 'AGT-WD',
      'legal-fee': 'LGL-WD',
      'fieldwork-force': 'FWF-WD',
      'construction-fee': 'CNST-WD',
      'caution-refund': 'CFT-WD',
    };

    const creatorIdentifier = req.user?.email || req.user?._id?.toString() || '';

    const newPayout = await FinancePayoutRequest.create({
      requestId: `${prefixMap[streamId]}-${shortRef()}`,
      streamId,
      streamTitle: meta.title,
      beneficiaryModel: meta.model,
      beneficiaryId: targetId,
      beneficiaryName: resolvedName,
      beneficiaryEmail: resolvedEmail,
      beneficiaryPhone: resolvedPhone,
      beneficiaryCode: resolvedCode,
      bankName,
      accountNumber,
      accountDetails: accountDetails || (bankName ? `${bankName} ••• ${accountNumber.slice(-4)}` : ''),
      feeType: feeType || meta.title,
      propertyRef: propertyRef || 'General Escrow Settlement',
      requestedAmount: amount,
      payableAmount: amount,
      stage: 'INITIATED',
      createdBy: creatorIdentifier,
      notes: notes || `${meta.title} withdrawal request`,
    });

    return res.status(201).json({
      success: true,
      message: 'Payout request created successfully.',
      request: newPayout,
    });
  } catch (error) {
    next(error);
  }
};

export const createPayoutRequest = (req, res, next) =>
  req.body?.streamId === 'construction-fee'
    ? withPartnerLock(req.body.beneficiaryId, () => createPayout(req, res, next))
    : createPayout(req, res, next);

export const updatePayoutRequestStage = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const { requestId } = req.params;
    const { stage } = req.body;

    if (!['INITIATED', 'IN_PROGRESS', 'PAID', 'REJECTED'].includes(stage)) {
      return res.status(400).json({ success: false, message: 'Invalid payout stage.' });
    }

    const payout = await FinancePayoutRequest.findOne({
      $or: [{ requestId }, ...(requestId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: requestId }] : [])],
    });

    if (!payout) {
      return res.status(404).json({ success: false, message: 'Payout request not found.' });
    }

    if (payout.stage === 'PAID' || payout.stage === 'REJECTED') {
      return res.status(400).json({
        success: false,
        message: `This payout request has already been marked ${payout.stage}.`,
      });
    }

    const actorIdentifier = req.user?.email || req.user?._id?.toString() || 'Finance Admin';

    if (
      stage === 'PAID' &&
      payout.createdBy &&
      payout.createdBy === actorIdentifier &&
      req.user?.role !== 'SUPER_ADMIN'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Separation of duties: a different Finance Officer or Super Admin must authorize PAID.',
      });
    }

    if (stage === 'REJECTED') {
      const lockedRejected = await FinancePayoutRequest.findOneAndUpdate(
        { _id: payout._id, stage: { $nin: ['PAID', 'REJECTED'] } },
        { $set: { stage: 'REJECTED', processedBy: actorIdentifier } },
        { new: true }
      );
      if (!lockedRejected) {
        return res.status(409).json({ success: false, message: 'Payout status was already updated.' });
      }

      if (payout.streamId === 'agent-fee') {
        await Agent.updateOne(
          { _id: payout.beneficiaryId, 'transactions.txRef': payout.requestId, 'transactions.status': 'Pending' },
          {
            $inc: { pendingBalance: -payout.payableAmount },
            $set: {
              'transactions.$.status': 'Failed',
              'transactions.$.remarks': 'Declined by Finance Department',
            },
          }
        );
      } else if (payout.streamId === 'legal-fee') {
        await LegalWithdrawal.findOneAndUpdate(
          { requestId: payout.requestId },
          { $set: { status: 'REJECTED', note: 'Declined by Finance Department' } }
        );
      }

      return res.status(200).json({
        success: true,
        message: `Payout ${payout.requestId} rejected and pending hold released.`,
        request: lockedRejected,
      });
    }

    if (stage === 'PAID') {
      if (payout.streamId === 'construction-fee') {
        const { unpaid } = await getPartnerBalances(payout.beneficiaryId);
        if (payout.payableAmount > unpaid) {
          return res.status(400).json({
            success: false,
            message: `Payout exceeds the partner's unpaid balance of ₦${unpaid.toLocaleString()}.`,
          });
        }
      }

      const claimedPayout = await FinancePayoutRequest.findOneAndUpdate(
        { _id: payout._id, stage: { $nin: ['PAID', 'REJECTED'] } },
        { $set: { stage: 'PAID', paidAt: new Date(), processedBy: actorIdentifier } },
        { new: true }
      );

      if (!claimedPayout) {
        return res.status(409).json({ success: false, message: 'Payout has already been processed.' });
      }

      if (payout.streamId === 'agent-fee') {
        const agent = await Agent.findOneAndUpdate(
          { _id: payout.beneficiaryId, availableBalance: { $gte: payout.payableAmount } },
          {
            $inc: {
              availableBalance: -payout.payableAmount,
              totalRevenue: payout.payableAmount,
            },
          },
          { new: true }
        );

        if (!agent) {
          await FinancePayoutRequest.findByIdAndUpdate(payout._id, { $set: { stage: payout.stage, paidAt: null } });
          return res.status(400).json({ success: false, message: 'Insufficient agent balance for payout.' });
        }

        const existingTxn = agent.transactions.find((t) => t.txRef === payout.requestId);
        if (existingTxn) {
          await Agent.updateOne(
            { _id: agent._id, 'transactions.txRef': payout.requestId },
            {
              $inc: { pendingBalance: -payout.payableAmount },
              $set: {
                'transactions.$.status': 'Completed',
                'transactions.$.remarks': `Confirmed & paid by Finance (${actorIdentifier})`,
              },
            }
          );
        } else {
          await Agent.updateOne(
            { _id: agent._id },
            {
              $push: {
                transactions: {
                  $each: [
                    {
                      txRef: payout.requestId,
                      title: `${payout.feeType} Settlement`,
                      category: 'Bank Withdrawal',
                      amount: payout.payableAmount,
                      type: 'debit',
                      status: 'Completed',
                      location: payout.propertyRef,
                      remarks: payout.notes,
                    },
                  ],
                  $position: 0,
                },
              },
            }
          );
        }
      } else if (payout.streamId === 'construction-fee') {
        if (payout.projectId) {
          await BuildProject.findByIdAndUpdate(payout.projectId, {
            $inc: { settledPartnerAmount: payout.payableAmount },
          });
        }
        await syncConstructionPartnerWallet(payout.beneficiaryId);
      } else if (payout.streamId === 'legal-fee') {
        const counsel = await LegalCounsel.findById(payout.beneficiaryId);
        if (!counsel) {
          await FinancePayoutRequest.findByIdAndUpdate(payout._id, {
            $set: { stage: payout.stage, paidAt: null },
          });
          return res.status(404).json({ success: false, message: 'Law firm not found.' });
        }

        const { wallet, liveAvailable, livePaid } = await computeLegalFirmBalance(
          counsel,
          payout.requestId
        );

        if (payout.payableAmount > liveAvailable) {
          await FinancePayoutRequest.findByIdAndUpdate(payout._id, {
            $set: { stage: payout.stage, paidAt: null },
          });
          return res.status(400).json({
            success: false,
            message: `Insufficient law firm balance. Available: ₦${liveAvailable.toLocaleString()}, Requested: ₦${payout.payableAmount.toLocaleString()}.`,
          });
        }

        wallet.availableBalance = Math.max(0, liveAvailable - payout.payableAmount);
        wallet.totalPaidOut = livePaid + payout.payableAmount;
        await wallet.save();

        await LegalWithdrawal.findOneAndUpdate(
          { requestId: payout.requestId },
          {
            $set: {
              status: 'APPROVED_PAID',
              note: `Authorized & paid by Finance (${actorIdentifier})`,
            },
          }
        );
      } else if (payout.streamId === 'fieldwork-force') {
        const isMaterialRequest =
          payout.requestId?.startsWith('FWF-MAT-') ||
          (payout.feeType || '').toLowerCase().includes('material');

        if (isMaterialRequest) {
          if (!payout.activityId) {
            await FinancePayoutRequest.findByIdAndUpdate(payout._id, {
              $set: { stage: payout.stage, paidAt: null },
            });
            return res.status(400).json({
              success: false,
              message: 'No linked tenant lease (activityId) found for this material request.',
            });
          }

          const activity = await Activity.findById(payout.activityId);
          if (!activity || (activity.cautionFee || 0) < payout.payableAmount) {
            await FinancePayoutRequest.findByIdAndUpdate(payout._id, {
              $set: { stage: payout.stage, paidAt: null },
            });
            return res.status(400).json({
              success: false,
              message: `Insufficient tenant caution fee. Available: ₦${(activity?.cautionFee || 0).toLocaleString()}, Requested: ₦${payout.payableAmount.toLocaleString()}.`,
            });
          }

          activity.cautionFee = Math.max(0, (activity.cautionFee || 0) - payout.payableAmount);
          await activity.save();

          await MaintenanceTicket.findOneAndUpdate(
            { materialFinanceRequestId: payout.requestId },
            {
              $set: {
                materialFeeStatus: 'MATERIAL_FEE_PAID',
                materialPaidAt: new Date(),
                status: 'MATERIAL_FUNDED_PURCHASING',
              },
            }
          );
        } else {
          const wallet = await PartnerFinanceWallet.findOne({ partnerId: payout.beneficiaryId });
          if (!wallet) {
            await FinancePayoutRequest.findByIdAndUpdate(payout._id, {
              $set: { stage: payout.stage, paidAt: null },
            });
            return res.status(404).json({ success: false, message: 'Contractor wallet not found.' });
          }

          if (payout.payableAmount > (wallet.availableBalance || 0)) {
            await FinancePayoutRequest.findByIdAndUpdate(payout._id, {
              $set: { stage: payout.stage, paidAt: null },
            });
            return res.status(400).json({
              success: false,
              message: `Insufficient contractor balance. Available: ₦${(wallet.availableBalance || 0).toLocaleString()}, Requested: ₦${payout.payableAmount.toLocaleString()}.`,
            });
          }

          wallet.availableBalance = Math.max(0, (wallet.availableBalance || 0) - payout.payableAmount);
          wallet.totalPaidOut = (wallet.totalPaidOut || 0) + payout.payableAmount;
          await wallet.save();
        }
      } else if (payout.streamId === 'caution-refund' && payout.beneficiaryCode) {
        const activity = await Activity.findOneAndUpdate(
          { activityId: payout.beneficiaryCode, cautionFee: { $gte: payout.payableAmount } },
          { $inc: { cautionFee: -payout.payableAmount } },
          { new: true }
        );

        if (!activity) {
          await FinancePayoutRequest.findByIdAndUpdate(payout._id, { $set: { stage: payout.stage, paidAt: null } });
          return res.status(400).json({ success: false, message: 'Insufficient caution fee balance.' });
        }

        await User.findByIdAndUpdate(payout.beneficiaryId, {
          $push: {
            transactions: {
              txRef: payout.requestId,
              title: `Caution Fee Refund (${payout.propertyRef})`,
              category: 'Caution Refund',
              amount: payout.payableAmount,
              type: 'credit',
              status: 'Completed',
            },
          },
        });
      }

      await OutwardTransaction.create({
        txnId: `TXN-${shortRef()}`,
        propertyId: payout.beneficiaryCode || payout.requestId,
        propertyName: payout.propertyRef || payout.streamTitle,
        description: `${payout.streamTitle}: ${payout.notes || payout.feeType}`,
        deductionType: payout.streamId === 'caution-refund' ? 'CAUTION_REFUND' : 'DIRECT_DISBURSEMENT',
        providerName: payout.beneficiaryName,
        providerGmail: payout.beneficiaryEmail || `${payout.streamId}@asamaria.com`,
        grossInvoice: payout.requestedAmount,
        tenantDebitedTotal: payout.requestedAmount,
        providerNetPaid: payout.payableAmount,
        platformFeeEarned: 0,
        status: 'COMPLETED',
      });

      return res.status(200).json({
        success: true,
        message: `Payout ${payout.requestId} updated to PAID.`,
        request: claimedPayout,
      });
    }

    payout.stage = stage;
    payout.processedBy = actorIdentifier;
    await payout.save();

    return res.status(200).json({
      success: true,
      message: `Payout ${payout.requestId} updated to ${stage}.`,
      request: payout,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 9. PROPERTY RENTALS & CAUTION DEDUCTION LEDGER (PropertyLedgerManager.jsx)
// ============================================================================
export const getPropertyCautionLedgers = async (req, res, next) => {
  try {
    const [rentalActivities, agents, counsels, workers] = await Promise.all([
      Activity.find({ kind: { $in: ['Rental', 'Short-Let'] } })
        .populate('user', 'name email cautionEscrows')
        .populate('property', 'title location address'),
      Agent.find({}).select('name email bankAccounts availableBalance'),
      LegalCounsel.find({}).select('name firmName email'),
      Workforce.find({}).select('name serviceCategory email'),
    ]);

    const propertyMap = {};
    rentalActivities.forEach((act) => {
      if (!act.property || !act.user) return;
      const propId = act.property._id.toString();
      if (!propertyMap[propId]) {
        propertyMap[propId] = {
          id: propId,
          code: `PROP-${propId.slice(-4).toUpperCase()}`,
          name: act.property.title || act.title,
          address: act.property.location || act.location || 'Lagos, Nigeria',
          totalUnits: 0,
          tenants: [],
        };
      }
      propertyMap[propId].totalUnits += 1;
      propertyMap[propId].tenants.push({
        id: act._id.toString(),
        activityId: act.activityId,
        userId: act.user._id.toString(),
        name: act.user.name,
        unit: `Unit ${propertyMap[propId].totalUnits}`,
        email: act.user.email,
        cautionFee: act.cautionFee || 0,
        leaseStatus: act.status === 'Completed' ? 'EXPIRED_HOLD' : 'ACTIVE',
        leaseEnd: act.updatedAt.toISOString().split('T')[0],
      });
    });

    const providers = {};
    for (const w of workers) {
      const wallet = await getOrCreatePartnerWallet('Workforce', w);
      providers[w.email.toLowerCase()] = {
        name: `${w.name} (${w.serviceCategory})`,
        balance: wallet.availableBalance,
        bank: `${wallet.bankName} (${wallet.accountNumber})`,
        model: 'Workforce',
        id: w._id.toString(),
      };
    }
    for (const a of agents) {
      const bank = a.bankAccounts?.find((b) => b.isPrimary) || a.bankAccounts?.[0];
      providers[a.email.toLowerCase()] = {
        name: a.name,
        balance: a.availableBalance || 0,
        bank: bank ? `${bank.bankName} (${bank.accountNumber})` : 'Agent Wallet',
        model: 'Agent',
        id: a._id.toString(),
      };
    }
    for (const c of counsels) {
      const wallet = await getOrCreatePartnerWallet('LegalCounsel', c);
      providers[c.email.toLowerCase()] = {
        name: c.firmName || c.name,
        balance: wallet.availableBalance,
        bank: `${wallet.bankName} (${wallet.accountNumber})`,
        model: 'LegalCounsel',
        id: c._id.toString(),
      };
    }

    return res.status(200).json({
      success: true,
      properties: Object.values(propertyMap),
      providers,
    });
  } catch (error) {
    next(error);
  }
};

export const executePropertyCautionDeduction = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const {
      propertyId,
      deductionMode,
      targetActivityId,
      billAmount,
      serviceDescription,
      targetGmail,
    } = req.body;

    const grossBill = Number(billAmount);
    if (!grossBill || grossBill <= 0 || !targetGmail || !serviceDescription) {
      return res.status(400).json({
        success: false,
        message: 'Valid billAmount, targetGmail, and serviceDescription are required.',
      });
    }

    const cleanEmail = targetGmail.trim().toLowerCase();

    let providerType = 'Workforce';
    let providerDoc = await Workforce.findOne({ email: cleanEmail });
    if (!providerDoc) {
      providerType = 'Agent';
      providerDoc = await Agent.findOne({ email: cleanEmail });
    }
    if (!providerDoc) {
      providerType = 'LegalCounsel';
      providerDoc = await LegalCounsel.findOne({ email: cleanEmail });
    }

    if (!providerDoc) {
      return res.status(404).json({
        success: false,
        message: `Gmail "${targetGmail}" is not registered as a verified service provider, agent, or legal counsel.`,
      });
    }

    const clientFee = Math.round(grossBill * 0.025 * 100) / 100;
    const providerFee = Math.round(grossBill * 0.025 * 100) / 100;
    const totalTenantDebit = grossBill + clientFee;
    const netProviderCredit = grossBill - providerFee;
    const platformFeeEarned = clientFee + providerFee;

    let targetActivities = [];
    if (deductionMode === 'SHARED') {
      targetActivities = await Activity.find({
        property: propertyId,
        kind: { $in: ['Rental', 'Short-Let'] },
      }).populate('user', 'name email');
    } else {
      const single = await Activity.findById(targetActivityId).populate('user', 'name email');
      if (single) targetActivities = [single];
    }

    if (targetActivities.length === 0) {
      return res.status(404).json({ success: false, message: 'No eligible tenant caution ledgers found.' });
    }

    const perTenantShare =
      deductionMode === 'SHARED'
        ? Math.round((totalTenantDebit / targetActivities.length) * 100) / 100
        : totalTenantDebit;

    const affectedTenants = [];
    for (const act of targetActivities) {
      act.cautionFee = Math.max(0, (act.cautionFee || 0) - perTenantShare);
      await act.save();
      affectedTenants.push({
        userId: act.user?._id,
        activityId: act._id,
        name: act.user?.name || 'Tenant',
        debitedAmount: perTenantShare,
      });
    }

    if (providerType === 'Agent') {
      providerDoc.availableBalance = (providerDoc.availableBalance || 0) + netProviderCredit;
      providerDoc.transactions.push({
        txRef: `DED-${Date.now()}`,
        title: serviceDescription,
        category: 'Inspection Fee',
        amount: netProviderCredit,
        type: 'credit',
        status: 'Completed',
      });
      await providerDoc.save();
    } else {
      const wallet = await getOrCreatePartnerWallet(providerType, providerDoc);
      wallet.availableBalance = (wallet.availableBalance || 0) + netProviderCredit;
      await wallet.save();
    }

    const propertyDoc = await Property.findById(propertyId);
    const txn = await OutwardTransaction.create({
      txnId: `TXN-${Math.floor(10000 + Math.random() * 90000)}`,
      propertyId: `PROP-${propertyId.toString().slice(-4).toUpperCase()}`,
      propertyObjectId: propertyDoc?._id || null,
      propertyName: propertyDoc?.title || targetActivities[0].title,
      description: serviceDescription,
      deductionType: deductionMode === 'SHARED' ? 'SHARED_COMPOUND' : 'SINGLE_TENANT',
      providerName: providerDoc.firmName || providerDoc.name,
      providerGmail: cleanEmail,
      grossInvoice: grossBill,
      tenantDebitedTotal: totalTenantDebit,
      providerNetPaid: netProviderCredit,
      platformFeeEarned,
      affectedTenants,
      status: 'COMPLETED',
    });

    return res.status(200).json({
      success: true,
      message: `Debited caution fee(s) and credited ₦${netProviderCredit.toLocaleString()} to ${cleanEmail}.`,
      transaction: txn,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// 10. MASTER OUTWARD PAYOUT HISTORY (FinancialPayoutHistoryManager.jsx)
// ============================================================================
export const getOutwardTransactionHistory = async (req, res, next) => {
  try {
    const { startDate, endDate, type, search } = req.query;
    const query = {};

    if (type && type !== 'ALL') {
      query.deductionType = type;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(`${startDate}T00:00:00.000Z`);
      if (endDate) query.createdAt.$lte = new Date(`${endDate}T23:59:59.999Z`);
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { txnId: { $regex: safeSearch, $options: 'i' } },
        { propertyName: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
        { providerGmail: { $regex: safeSearch, $options: 'i' } },
        { providerName: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const txns = await OutwardTransaction.find(query).sort({ createdAt: -1 });

    const formatted = txns.map((t) => ({
      id: t.txnId,
      _id: t._id,
      date: t.createdAt.toISOString().split('T')[0],
      propertyName: t.propertyName,
      propertyId: t.propertyId,
      description: t.description,
      deductionType: t.deductionType,
      providerName: t.providerName,
      providerGmail: t.providerGmail,
      grossInvoice: t.grossInvoice,
      tenantDebitedTotal: t.tenantDebitedTotal,
      providerNetPaid: t.providerNetPaid,
      platformFeeEarned: t.platformFeeEarned,
      status: t.status,
    }));

    return res.status(200).json({
      success: true,
      transactions: formatted,
    });
  } catch (error) {
    next(error);
  }
};
