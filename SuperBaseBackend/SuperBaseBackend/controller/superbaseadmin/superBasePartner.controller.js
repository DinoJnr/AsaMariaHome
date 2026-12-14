import { LegalCounsel } from '../../models/auth/LegalCounsel.model.js';
import { Workforce } from '../../models/auth/Workforce.model.js';
import {ConstructionPartner}  from '../../models/construction/ConstructionPartner.model.js';
import Agent from '../../models/auth/Agent.model.js';
import BuildProject from '../../models/build/BuildProject.model.js';
import { Property } from '../../models/agent/Property.model.js';
import MaintenanceTicket from '../../models/maintenance/MaintenanceTicket.model.js';
import { wrap } from '../../utils/error.js';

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
  const { isVerified } = req.body;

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
  }
  await partner.save();

  res.json({
    success: true,
    message: `Verification status updated to ${partner.isVerified}`,
    isVerified: partner.isVerified,
  });
});

// PATCH /superbase/partners/:category/:id/status
export const togglePartnerStatus = wrap(async (req, res) => {
  const { category, id } = req.params;
  const { status } = req.body;

  let Model;
  if (category === 'Legal') Model = LegalCounsel;
  else if (category === 'Construction Firm') Model = ConstructionPartner;
  else if (category === 'Fieldwork') Model = Workforce;
  else if (category === 'Agents') Model = Agent;

  const partner = await Model.findById(id);
  if (!partner) return res.status(404).json({ message: 'Partner not found.' });

  if (category === 'Legal' || category === 'Fieldwork') {
    partner.status = status === 'ACTIVE' ? 'Active' : status === 'SUSPENDED' ? 'Suspended' : 'Pending';
  } else if (category === 'Construction Firm') {
    partner.status = status;
  }
  await partner.save();

  res.json({ success: true, message: `Partner status updated to ${status}`, status });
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