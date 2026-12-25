import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { Workforce } from '../../models/auth/Workforce.model.js';
import {ConstructionPartner}  from '../../models/construction/ConstructionPartner.model.js';
import Agent from '../../models/auth/Agent.model.js';
import BuildProject from '../../models/build/BuildProject.model.js';
import { Property } from '../../models/agent/Property.model.js';
import MaintenanceTicket from '../../models/maintenance/MaintenanceTicket.model.js';
import Activity from '../../models/user/Activity.model.js';
import { wrap } from '../../utils/error.js';
import {
  activityTotalsPipeline,
  outwardTotalsPipeline,
  AGENCY_PLATFORM_RATE,
  LEGAL_PLATFORM_RATE,
} from '../../utils/profitAggregates.js';
// Add these 2 imports at the top of controller/superbaseadmin/superBasePartner.controller.js
import {
  OutwardTransaction,
  FinancePayoutRequest,
} from '../../models/finance/FinanceLedger.model.js';

// GET /superbase/partners
export const getAllPartners = wrap(async (req, res) => {
  const [legals, fieldworks, constructions, agents, buildProjects, maintenanceTickets] =
    await Promise.all([
      LegalCounsel.find().lean(),
      Workforce.find().lean(),
      ConstructionPartner.find().lean(),
      Agent.find().lean(),
      BuildProject.find()
        .select('assignedPartner quotingPartner fundedAmount settledPartnerAmount status')
        .lean(),
      MaintenanceTicket.find()
        .select('assignedWorker status totalQuote')
        .lean(),
    ]);

  const partners = [];

  // 1. Legal Counsel (Real Model Data)
  (legals || []).forEach((p) => {
    partners.push({
      id: p._id,
      partnerCategory: 'Legal',
      partnerName: p.firmName || p.name,
      leadRepresentative: p.name,
      licenseOrId: p.legalRollNumber || 'SCN-PENDING',
      email: p.email,
      phone: p.phone,
      primaryLocation: p.areas?.length ? p.areas.join(', ') : 'Lagos, Nigeria',
      bio: `Specialties: ${(p.specialties || []).join(', ') || 'General Law'} • Rate: ${p.standardRate ?? 9}%`,
      accountStatus: (p.status || 'ACTIVE').toUpperCase(),
      isVerified: Boolean(p.isVerified),
      kyc: {
        ninVerified: Boolean(p.legalRollNumber),
        bvnMatched: Boolean(p.isVerified),
        tier: p.isVerified ? 'TIER 2 VERIFIED' : 'TIER 1 BASIC',
      },
      security: {
        biometricEnabled: false,
        twoFactorEnabled: false,
        transactionPinSet: false,
      },
      eTrailSettlement: {
        bankName: 'Legal Escrow Settlement',
        accountNumber: p.legalRollNumber || 'Pending',
        accountName: p.firmName || p.name,
        status: p.isVerified ? 'Verified' : 'Pending',
      },
      financials: {
        totalAmountPaid: 0,
        availableWalletBalance: 0,
        pendingWorkBalance: 0,
      },
      credentials: {
        tradeQualifications: p.specialties?.length ? p.specialties : ['Legal Counsel'],
        supportingDocs: [],
      },
    });
  });

  // 2. Fieldwork (Real Workforce Model + Maintenance Ticket Financials)
  (fieldworks || []).forEach((p) => {
    const wId = p._id.toString();
    const myTickets = maintenanceTickets.filter(
      (t) => t.assignedWorker && t.assignedWorker.toString() === wId
    );
    const totalPaid = myTickets
      .filter((t) => t.status === 'COMPLETED_AND_PAID')
      .reduce((sum, t) => sum + (Number(t.totalQuote) || 0), 0);
    const pendingBalance = myTickets
      .filter((t) => !['COMPLETED_AND_PAID', 'REJECTED_BY_ADMIN'].includes(t.status))
      .reduce((sum, t) => sum + (Number(t.totalQuote) || 0), 0);

    const quals = (p.trades || []).map((t) => t.tradeName).filter(Boolean);

    partners.push({
      id: p._id,
      partnerCategory: 'Fieldwork',
      partnerName: p.companyName || p.name,
      leadRepresentative: p.name,
      licenseOrId: `FW-${wId.slice(-6).toUpperCase()}`,
      email: p.email,
      phone: p.phone,
      primaryLocation: p.areas?.length ? p.areas.join(', ') : 'Lagos State, Nigeria',
      bio: `${p.serviceCategory || 'Field Infrastructure Contractor'} • Duty: ${p.dutyStatus || 'Available'}`,
      accountStatus: (p.status || 'ACTIVE').toUpperCase(),
      isVerified: Boolean(p.isVerified),
      kyc: {
        ninVerified: Boolean(p.governmentIdUrl),
        bvnMatched: Boolean(p.accountNumber),
        tier: p.governmentIdUrl && p.accountNumber ? 'TIER 2 VERIFIED' : 'TIER 1 BASIC',
      },
      security: {
        biometricEnabled: false,
        twoFactorEnabled: false,
        transactionPinSet: false,
      },
      eTrailSettlement: {
        bankName: p.bankName || 'Not Configured',
        accountNumber: p.accountNumber || '—',
        accountName: p.accountName || p.name,
        status: p.accountNumber ? 'Verified' : 'Unverified',
      },
      financials: {
        totalAmountPaid: totalPaid,
        availableWalletBalance: 0,
        pendingWorkBalance: pendingBalance,
      },
      credentials: {
        tradeQualifications: quals.length ? quals : [p.serviceCategory || 'Fieldwork'],
        supportingDocs: p.governmentIdUrl
          ? [{ name: p.governmentIdName || 'Government ID', url: p.governmentIdUrl }]
          : [],
      },
    });
  });

  // 3. Construction Partners (Real Model + BuildProject Financials)
  (constructions || []).forEach((p) => {
    const cId = p._id.toString();
    const myProjects = buildProjects.filter(
      (bp) =>
        (bp.assignedPartner && bp.assignedPartner.toString() === cId) ||
        (bp.quotingPartner && bp.quotingPartner.toString() === cId)
    );
    const totalPaid = myProjects.reduce(
      (sum, bp) => sum + (Number(bp.settledPartnerAmount) || 0),
      0
    );
    const activeEscrow = myProjects
      .filter((bp) => !['Completed', 'Rejected'].includes(bp.status))
      .reduce((sum, bp) => sum + (Number(bp.fundedAmount) || 0), 0);

    partners.push({
      id: p._id,
      partnerCategory: 'Construction Firm',
      partnerName: p.companyName,
      leadRepresentative: p.contactPerson,
      licenseOrId: p.regNumber,
      email: p.email,
      phone: p.phone,
      primaryLocation: 'Nigeria',
      bio: `CAC Reg: ${p.regNumber} • ${myProjects.length} Build Project(s)`,
      accountStatus: (p.status || 'ACTIVE').toUpperCase(),
      isVerified: Boolean(p.isVerified),
      kyc: {
        ninVerified: Boolean(p.regNumber),
        bvnMatched: Boolean(p.bankVerifiedAt || p.accountNumber),
        tier: p.bankVerifiedAt || p.accountNumber ? 'TIER 2 VERIFIED' : 'TIER 1 BASIC',
      },
      security: {
        biometricEnabled: false,
        twoFactorEnabled: false,
        transactionPinSet: false,
      },
      eTrailSettlement: {
        bankName: p.bankName || 'Not Configured',
        accountNumber: p.accountNumber || '—',
        accountName: p.accountName || p.companyName,
        status: p.bankVerifiedAt ? 'Verified' : p.accountNumber ? 'Submitted' : 'Unverified',
      },
      financials: {
        totalAmountPaid: totalPaid,
        availableWalletBalance: 0,
        pendingWorkBalance: Math.max(activeEscrow - totalPaid, 0),
      },
      credentials: {
        tradeQualifications: ['Civil & Structural Engineering'],
        supportingDocs: [],
      },
    });
  });

  // 4. Agents (Real Wallet & Bank Accounts from Agent Model)
  (agents || []).forEach((p) => {
    const primaryBank = p.bankAccounts?.find((b) => b.isPrimary) || p.bankAccounts?.[0] || null;
    partners.push({
      id: p._id,
      partnerCategory: 'Agents',
      partnerName: p.agencyName || p.name,
      leadRepresentative: p.name,
      licenseOrId: p.agentLicenseNo || 'UNLICENSED',
      email: p.email,
      phone: p.phone,
      primaryLocation: p.officeAddress || 'Nigeria',
      bio: p.bio || 'Real Estate Agent',
      accountStatus: 'ACTIVE',
      isVerified: true,
      kyc: {
        ninVerified: Boolean(p.agentLicenseNo),
        bvnMatched: Boolean(primaryBank),
        tier: p.agentLicenseNo && primaryBank ? 'TIER 2 VERIFIED' : 'TIER 1 BASIC',
      },
      security: {
        biometricEnabled: false,
        twoFactorEnabled: false,
        transactionPinSet: Boolean(p.transactionPin),
      },
      eTrailSettlement: {
        bankName: primaryBank?.bankName || 'Not Configured',
        accountNumber: primaryBank?.accountNumber || '—',
        accountName: primaryBank?.accountName || p.name,
        status: primaryBank ? 'Verified' : 'Unverified',
      },
      financials: {
        totalAmountPaid: Number(p.totalRevenue) || 0,
        availableWalletBalance: Number(p.availableBalance) || 0,
        pendingWorkBalance: Number(p.pendingBalance) || 0,
      },
      credentials: {
        tradeQualifications: [p.role === 'AGENCY_ADMIN' ? 'Agency Admin' : 'Licensed Real Estate Agent'],
        supportingDocs: [],
      },
    });
  });

  res.json({ success: true, count: partners.length, partners });
});

// PATCH /superbase/partners/:category/:id/verify
export const togglePartnerVerification = wrap(async (req, res) => {
  const { category, id } = req.params;
  const { isVerified } = req.body || {};

  let Model;
  if (category === 'Legal') Model = LegalCounsel;
  else if (category === 'Construction Firm') Model = ConstructionPartner;
  else if (category === 'Fieldwork') Model = Workforce;
  else return res.status(400).json({ message: 'Agents do not require manual assignment verification.' });

  const partner = await Model.findById(id);
  if (!partner) return res.status(404).json({ message: 'Partner account not found.' });

  partner.isVerified = Boolean(isVerified);
  if (category === 'Construction Firm') {
    partner.status = partner.isVerified ? 'ACTIVE' : 'PENDING_VERIFICATION';
  } else if (category === 'Legal' || category === 'Fieldwork') {
    partner.status = partner.isVerified ? 'Active' : 'Pending';
  }
  await partner.save();

  res.json({
    success: true,
    message: `Verification status updated to ${partner.isVerified}`,
    isVerified: partner.isVerified,
    status: partner.status,
  });
});

// PATCH /superbase/partners/:category/:id/status
export const togglePartnerStatus = wrap(async (req, res) => {
  const { category, id } = req.params;
  const normalizedStatus = String(req.body?.status || '').toUpperCase();

  let Model;
  if (category === 'Legal') Model = LegalCounsel;
  else if (category === 'Construction Firm') Model = ConstructionPartner;
  else if (category === 'Fieldwork') Model = Workforce;
  else if (category === 'Agents') Model = Agent;
  else return res.status(400).json({ message: 'Invalid partner category.' });

  const partner = await Model.findById(id);
  if (!partner) return res.status(404).json({ message: 'Partner not found.' });

  if (category === 'Legal' || category === 'Fieldwork') {
    partner.status =
      normalizedStatus === 'ACTIVE'
        ? 'Active'
        : normalizedStatus === 'SUSPENDED'
          ? 'Suspended'
          : 'Pending';
  } else if (category === 'Construction Firm' || category === 'Agents') {
    partner.status = normalizedStatus;
  }
  await partner.save();

  res.json({ success: true, message: `Partner status updated to ${partner.status}`, status: partner.status });
});
// PATCH /superbase/partners/:category/:id/profile
export const updatePartnerProfile = wrap(async (req, res) => {
  const { category, id } = req.params;
  const { partnerName, leadRepresentative, email, phone, primaryLocation, bio } = req.body;

  if (category === 'Legal') {
    await LegalCounsel.findByIdAndUpdate(id, {
      ...(partnerName && { firmName: partnerName }),
      ...(leadRepresentative && { name: leadRepresentative }),
      ...(email && { email }),
      ...(phone && { phone }),
    });
  } else if (category === 'Fieldwork') {
    await Workforce.findByIdAndUpdate(id, {
      ...(partnerName && { companyName: partnerName }),
      ...(leadRepresentative && { name: leadRepresentative }),
      ...(email && { email }),
      ...(phone && { phone }),
    });
  } else if (category === 'Construction Firm') {
    await ConstructionPartner.findByIdAndUpdate(id, {
      ...(partnerName && { companyName: partnerName }),
      ...(leadRepresentative && { contactPerson: leadRepresentative }),
      ...(email && { email }),
      ...(phone && { phone }),
    });
  } else if (category === 'Agents') {
    await Agent.findByIdAndUpdate(id, {
      ...(partnerName && { agencyName: partnerName }),
      ...(leadRepresentative && { name: leadRepresentative }),
      ...(email && { email }),
      ...(phone && { phone }),
      ...(primaryLocation && { officeAddress: primaryLocation }),
      ...(bio && { bio }),
    });
  }

  res.json({ success: true, message: 'Partner profile updated.' });
});

// GET /superbase/build-projects (Read-Only Monitoring Feed)
export const getSuperbaseBuildProjects = wrap(async (req, res) => {
  const projects = await BuildProject.find()
    .populate('client', 'name email phone')
    .populate('quotingPartner', 'companyName contactPerson email phone regNumber')
    .populate('assignedPartner', 'companyName contactPerson email phone regNumber')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    count: projects.length,
    projects,
  });
});

// GET /superbase/ecosystem (All Listed Properties & Linked Agents)
export const getSuperbaseEcosystem = wrap(async (req, res) => {
  const [properties, agents] = await Promise.all([
    Property.find({ isListed: true })
      .populate(
        'agent',
        'name agencyName agentLicenseNo email phone avatar officeAddress bio role createdAt'
      )
      .sort({ createdAt: -1 })
      .lean(),
    Agent.find()
      .select('name agencyName agentLicenseNo email phone avatar officeAddress bio role createdAt')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const listingCounts = {};
  properties.forEach((prop) => {
    const aId = prop.agent?._id?.toString() || prop.agent?.toString();
    if (aId) listingCounts[aId] = (listingCounts[aId] || 0) + 1;
  });

  const enrichedAgents = agents.map((ag) => ({
    ...ag,
    totalListings: listingCounts[ag._id.toString()] || 0,
  }));

  res.json({
    success: true,
    properties,
    agents: enrichedAgents,
  });
});
// GET /superbase/transactions (Unified Live Transactions & Payouts across Finance, Construction & Agents)
// GET /superbase/transactions (Accurate Financial Accounting + Live Stream)
export const getSuperbaseLiveTransactions = wrap(async (req, res) => {
  const [outwardTxns, payoutRequests, buildProjects, agents, activities] = await Promise.all([
    OutwardTransaction.find({}).sort({ createdAt: -1 }).limit(200).lean(),
    FinancePayoutRequest.find({}).sort({ createdAt: -1 }).limit(200).lean(),
    BuildProject.find({})
      .select('ticketId title clientName clientEmail fundedAmount settledPartnerAmount serviceChargePercent transactions createdAt')
      .lean(),
    Agent.find({ 'transactions.0': { $exists: true } })
      .select('name agencyName email totalRevenue availableBalance pendingBalance transactions')
      .lean(),
    Activity.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
  ]);

  const transactions = [];

  // 1. CLIENT MONEY IN: Construction Deposits
  let constructionDepositsIn = 0;
  let constructionPlatformProfit = 0;
  let constructionSitePaidOut = 0;

  buildProjects.forEach((bp) => {
    const funded = Number(bp.fundedAmount) || 0;
    const settled = Number(bp.settledPartnerAmount) || 0;
    const totalChargePct = Number(bp.serviceChargePercent) || 12.5;
    // Out of 12.5% service charge on top of base cost: 10% goes to construction firm, 2.5% is AsaMaria profit
    const baseCost = funded / (1 + totalChargePct / 100);
    const platformCut = Math.max(0, funded - baseCost * 1.1);

    constructionDepositsIn += funded;
    constructionPlatformProfit += platformCut;
    constructionSitePaidOut += settled;

    (bp.transactions || []).forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const txBase = amt / (1 + totalChargePct / 100);
      const txProfit = Math.max(0, amt - txBase * 1.1);

      transactions.push({
        id: tx.txId || tx.receiptRef || tx._id,
        txRef: tx.receiptRef || tx.txId,
        payerName: bp.clientName || 'Construction Client',
        name: bp.clientName || 'Construction Client',
        title: bp.title,
        description: `${tx.status || 'Client Construction Deposit'} — ${bp.ticketId}`,
        category: 'Construction Deposit',
        flowDirection: 'INFLOW',
        amount: amt,
        platformFee: Math.round(txProfit * 100) / 100,
        type: 'credit',
        status: 'Completed',
        createdAt: tx.paidAt || bp.createdAt,
      });
    });
  });

  // 2. CLIENT MONEY IN: Property Sales, Land, Rentals & Short-Lets + Legal fees (Activity)
  // This block only builds the live feed (newest 200). The TOTALS come from full-collection
  // aggregates below, so they never depend on how many rows are shown.
  const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

  activities.forEach((act) => {
    if (act.status === 'Cancelled') return;

    // Activity stores totalPaid (not totalAmount/price/amount, which never existed on this model)
    const totalPaid =
      Number(act.totalPaid) ||
      (Number(act.propertyPrice) || 0) + (Number(act.agencyFee) || 0) + (Number(act.cautionFee) || 0);
    const agencyCut =
      Number(act.platformFee) > 0
        ? Number(act.platformFee)
        : round2((Number(act.agencyFee) || 0) * AGENCY_PLATFORM_RATE);

    if (totalPaid > 0) {
      transactions.push({
        id: act.activityId || act._id,
        txRef: act.activityId || String(act._id).slice(-8).toUpperCase(),
        payerName: act.user?.name || 'Client',
        name: act.user?.name || 'Client',
        title: act.title || act.kind || 'Property Payment',
        description: `${act.kind || 'Property'} — ${act.title || 'Settlement'}`,
        category: act.kind || 'Property Transaction',
        flowDirection: 'INFLOW',
        amount: totalPaid,
        platformFee: agencyCut,
        type: 'credit',
        status: act.status || 'Completed',
        createdAt: act.createdAt,
      });
    }

    if (act.legalFeeStatus === 'Paid' && Number(act.legalFee) > 0) {
      const legalCut =
        Number(act.legalPlatformFee) > 0
          ? Number(act.legalPlatformFee)
          : Number(act.legalFeePercent) > 0
            ? round2(Number(act.legalFee) * LEGAL_PLATFORM_RATE)
            : 0;

      transactions.push({
        id: `${act.activityId || act._id}-LEGAL`,
        txRef: `${act.activityId || String(act._id).slice(-8).toUpperCase()}-LGL`,
        payerName: act.user?.name || 'Client',
        name: act.user?.name || 'Client',
        title: `Legal fee: ${act.title || 'Property'}`,
        description: `Legal Fee — ${act.title || 'Settlement'}`,
        category: 'Legal Fee',
        flowDirection: 'INFLOW',
        amount: Number(act.legalFee),
        platformFee: legalCut,
        type: 'credit',
        status: 'Completed',
        createdAt: act.legalFeePaidAt || act.updatedAt || act.createdAt,
      });
    }
  });

  // 3. OUTWARD DISBURSEMENTS & CAUTION DEDUCTIONS (Money Paid Out + Caution Fee Cuts)
  outwardTxns.forEach((t) => {
    const netPaid = Number(t.providerNetPaid || t.grossInvoice || 0);
    const feeEarned = Number(t.platformFeeEarned || 0);

    transactions.push({
      id: t.txnId || t._id,
      txRef: t.txnId,
      payerName: t.providerName,
      name: t.providerName,
      title: t.propertyName,
      description: `${t.description} (${t.propertyName})`,
      category: t.deductionType || 'Disbursement',
      flowDirection: 'OUTFLOW',
      amount: netPaid,
      platformFee: feeEarned,
      type: 'debit',
      status: t.status || 'COMPLETED',
      createdAt: t.createdAt,
    });
  });

  // 4. ACTIVE PAYOUT REQUESTS (Pending / In-Progress)
  payoutRequests
    .filter((p) => p.stage !== 'PAID')
    .forEach((p) => {
      transactions.push({
        id: p.requestId || p._id,
        txRef: p.requestId,
        payerName: p.beneficiaryName,
        name: p.beneficiaryName,
        title: p.streamTitle,
        description: `${p.streamTitle}: ${p.feeType} (${p.propertyRef || 'Escrow'})`,
        category: p.streamTitle,
        flowDirection: 'PENDING_OUTFLOW',
        amount: Number(p.payableAmount || p.requestedAmount || 0),
        platformFee: 0,
        type: 'debit',
        status: p.stage === 'REJECTED' ? 'Rejected' : p.stage === 'IN_PROGRESS' ? 'In Progress' : 'Initiated',
        createdAt: p.createdAt,
      });
    });

  // Sort all feed items newest-first
  transactions.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const payouts = payoutRequests
    .filter((p) => ['INITIATED', 'IN_PROGRESS'].includes(p.stage))
    .map((p) => ({
      id: p.requestId,
      who: p.beneficiaryName,
      cat: p.streamTitle,
      amt: Number(p.payableAmount || p.requestedAmount || 0),
      amount: Number(p.payableAmount || p.requestedAmount || 0),
      status: p.stage === 'IN_PROGRESS' ? 'In Progress (Finance)' : 'Initiated',
      date: p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : '—',
    }));

  // FULL-COLLECTION TOTALS (not limited to the 200 rows shown in the feed)
  const [[actTotals = {}], [outTotals = {}]] = await Promise.all([
    Activity.aggregate(activityTotalsPipeline()),
    OutwardTransaction.aggregate(outwardTotalsPipeline()),
  ]);

  const propertySalesIn = Number(actTotals.propertySalesIn) || 0;
  const agencyPlatformProfit = Number(actTotals.agencyPlatformProfit) || 0;
  const legalFeesIn = Number(actTotals.legalFeesIn) || 0;
  const legalPlatformProfit = Number(actTotals.legalPlatformProfit) || 0;
  const outwardPaidTotal = Number(outTotals.paidOut) || 0;
  const cautionPlatformProfit = Number(outTotals.platformFee) || 0; // caution deductions + fieldwork/maintenance 5%

  res.json({
    success: true,
    financialSummary: {
      totalClientDepositedIn: Math.round(constructionDepositsIn + propertySalesIn + legalFeesIn),
      // Every stream, once each: Construction + Agents/Property + Legal + Fieldwork/Maintenance/Caution
      netPlatformProfit: Math.round(
        constructionPlatformProfit + agencyPlatformProfit + legalPlatformProfit + cautionPlatformProfit
      ),
      totalPaidOut: Math.round(outwardPaidTotal + constructionSitePaidOut),
      breakdown: {
        constructionDepositsIn: Math.round(constructionDepositsIn),
        constructionPlatformProfit: Math.round(constructionPlatformProfit),
        propertySalesIn: Math.round(propertySalesIn),
        propertyPlatformProfit: Math.round(agencyPlatformProfit),
        legalFeesIn: Math.round(legalFeesIn),
        legalPlatformProfit: Math.round(legalPlatformProfit),
        cautionPlatformProfit: Math.round(cautionPlatformProfit),
      },
    },
    transactions,
    payouts,
  });
});