import crypto from 'crypto';
import { getPartnerBalances, syncConstructionPartnerWallet, withPartnerLock } from '../../services/constructionBalance.js';
import { runInTransaction } from '../../utils/withTransaction.js';
import BuildProject from '../../models/build/BuildProject.model.js';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import User from '../../models/auth/User.model.js';
import { ConstructionPartner } from '../../models/construction/ConstructionPartner.model.js';
import { FinancePayoutRequest } from '../../models/finance/FinanceLedger.model.js';

const generateTicketId = () =>
  `AM-PRJ-${Math.floor(100 + Math.random() * 900)}-${Date.now().toString().slice(-3)}`;

const PARTNER_SELECT = 'companyName contactPerson email phone regNumber isVerified status';

/* -------------------------------------------------------------------------- */
/*  CLIENT ENDPOINTS                                                          */
/* -------------------------------------------------------------------------- */

export const createBuildRequest = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const client = await User.findById(userId).select('name email phone walletBalance');
    if (!client) {
      return res.status(404).json({ success: false, message: 'Client account not found' });
    }

    const {
      propertyType,
      scope,
      targetLocation,
      siteAddress,
      budget,
      timeline,
      architecturalPlan,
      blueprintUrl,
    } = req.body;

    const cleanType = (propertyType || 'residential').replace(/_/g, ' ');
    const project = await BuildProject.create({
      ticketId: generateTicketId(),
      client: client._id,
      clientName: client.name,
      clientEmail: client.email,
      clientPhone: client.phone || '',
      title: `${cleanType.charAt(0).toUpperCase() + cleanType.slice(1)} Construction Project`,
      propertyType: propertyType || 'residential',
      scope: scope || 'fresh_build',
      targetLocation: targetLocation || siteAddress || '',
      siteAddress: siteAddress || targetLocation || '',
      userBudget: Number(budget) || 0,
      timeline: timeline || '',
      architecturalPlan: architecturalPlan || 'partner_architect',
      blueprintUrl: blueprintUrl || '',
      status: 'Pending',
    });

    return res.status(201).json({
      success: true,
      data: project,
      walletBalance: Number(client.walletBalance) || 0,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyBuildProjects = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const [projects, user] = await Promise.all([
      BuildProject.find({ client: userId })
        .populate('assignedPartner', PARTNER_SELECT)
        .populate('quotingPartner', PARTNER_SELECT)
        .sort({ createdAt: -1 }),
      User.findById(userId).select('walletBalance'),
    ]);

    return res.status(200).json({
      success: true,
      data: projects,
      walletBalance: Number(user?.walletBalance) || 0,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const selectProjectTier = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { tierKey } = req.body;
    const project = await BuildProject.findOne({ _id: req.params.id, client: userId })
      .populate('assignedPartner', PARTNER_SELECT)
      .populate('quotingPartner', PARTNER_SELECT);

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (project.tiers?.[tierKey]) {
      project.selectedTier = tierKey;
      project.evaluatedBudget = project.tiers[tierKey].directCost;
      await project.save();
    }

    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const submitQuoteDecision = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { decision, tierKey } = req.body;
    const project = await BuildProject.findOne({ _id: req.params.id, client: userId })
      .populate('assignedPartner', PARTNER_SELECT)
      .populate('quotingPartner', PARTNER_SELECT);

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const chosenTier = tierKey || project.selectedTier || 'medium';
    project.selectedTier = chosenTier;
    if (project.tiers?.[chosenTier]?.directCost) {
      project.evaluatedBudget = project.tiers[chosenTier].directCost;
    }

    project.status = decision === 'accept' ? 'Accepted' : 'Rejected';
    await project.save();

    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const fundProjectEscrow = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Enter a valid deposit amount' });
    }

    const project = await BuildProject.findOne({ _id: req.params.id, client: userId })
      .populate('assignedPartner', PARTNER_SELECT)
      .populate('quotingPartner', PARTNER_SELECT);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    try {
      await verifyTransactionPin(User, userId, req.body?.pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }

    const txId = `TX-${Date.now().toString().slice(-6)}`;
    const receiptRef = `REC-AM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const activePartner = project.assignedPartner || project.quotingPartner;

    const { updatedUser, updatedProject } = await runInTransaction(async (session) => {
      const user = await User.findOneAndUpdate(
        {
          _id: userId,
          $expr: {
            $gte: [
              { $subtract: ['$walletBalance', { $ifNull: ['$pendingWithdrawal', 0] }] },
              amount,
            ],
          },
        },
        {
          $inc: { walletBalance: -amount },
          $push: {
            transactions: {
              $each: [
                {
                  txRef: receiptRef,
                  title: `BuildHome Escrow Deposit (${project.ticketId})`,
                  category: 'Construction Escrow',
                  amount,
                  type: 'debit',
                  status: 'Completed',
                },
              ],
              $position: 0,
            },
          },
        },
        { new: true, session }
      );

      if (!user) {
        const err = new Error(
          'Insufficient wallet balance. Please top up your AsaMaria wallet first.'
        );
        err.statusCode = 400;
        throw err;
      }

      const updateOps = {
        $inc: { fundedAmount: amount },
        $push: {
          transactions: {
            $each: [
              {
                txId,
                receiptRef,
                amount,
                status: 'Verified Wallet Escrow',
                paidAt: new Date(),
              },
            ],
            $position: 0,
          },
        },
      };

      if (!project.assignedPartner && project.quotingPartner) {
        updateOps.$set = {
          assignedPartner: project.quotingPartner._id || project.quotingPartner,
        };
      }

      if (project.status === 'Accepted') {
        updateOps.$set = {
          ...(updateOps.$set || {}),
          status: 'Under Construction',
          currentPhase: 'Phase 1: Foundation & Substructure',
        };
      }

      const proj = await BuildProject.findByIdAndUpdate(project._id, updateOps, {
        new: true,
        session,
      })
        .populate('assignedPartner', PARTNER_SELECT)
        .populate('quotingPartner', PARTNER_SELECT);

      return { updatedUser: user, updatedProject: proj };
    });

    if (activePartner?._id) {
      await syncConstructionPartnerWallet(activePartner._id);
    }

    return res.status(200).json({
      success: true,
      data: updatedProject,
      walletBalance: updatedUser.walletBalance,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*  ADMIN ENDPOINTS                                                           */
/* -------------------------------------------------------------------------- */

export const getAllAdminBuildProjects = async (req, res) => {
  try {
    const [projects, partners] = await Promise.all([
      BuildProject.find({})
        .populate('quotingPartner', PARTNER_SELECT)
        .populate('assignedPartner', PARTNER_SELECT)
        .sort({ createdAt: -1 }),
      ConstructionPartner.find({ status: 'ACTIVE' })
        .select(PARTNER_SELECT)
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({ success: true, data: { projects, partners } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const routeRequestToQuotingPartner = async (req, res) => {
  try {
    const { partnerId } = req.body;
    const project = await BuildProject.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          quotingPartner: partnerId,
          status: 'Partner Assigned & In Review',
        },
      },
      { new: true }
    )
      .populate('quotingPartner', PARTNER_SELECT)
      .populate('assignedPartner', PARTNER_SELECT);

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const publishThreeTierQuote = async (req, res) => {
  try {
    const { tiers, serviceChargePercent } = req.body;
    const project = await BuildProject.findById(req.params.id)
      .populate('quotingPartner', PARTNER_SELECT)
      .populate('assignedPartner', PARTNER_SELECT);

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    if (tiers) project.tiers = tiers;
    if (!project.tiers?.medium?.directCost && !project.tiers?.base?.directCost) {
      return res.status(400).json({
        success: false,
        message: 'Consulting partner has not submitted the 3-tier BOQ quotation yet.',
      });
    }

    if (serviceChargePercent !== undefined) {
      project.serviceChargePercent = Number(serviceChargePercent);
    }

    const defaultTier = project.selectedTier || 'medium';
    if (project.tiers?.[defaultTier]?.directCost) {
      project.evaluatedBudget = project.tiers[defaultTier].directCost;
    }

    project.status = 'Quotation Ready';
    await project.save();

    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const dispatchConstructingPartner = async (req, res) => {
  try {
    const { partnerId, adminNote, priority, mobilizationDate } = req.body;
    const project = await BuildProject.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          assignedPartner: partnerId,
          assignedDate: new Date(),
          partnerAcceptanceStatus: 'PENDING_PARTNER_ACCEPTANCE',
          adminNote: adminNote || '',
          priority: priority || 'NORMAL',
          mobilizationDate: mobilizationDate || '',
        },
      },
      { new: true }
    )
      .populate('assignedPartner', PARTNER_SELECT)
      .populate('quotingPartner', PARTNER_SELECT);

    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/* -------------------------------------------------------------------------- */
/*  CONSULTING PARTNER PORTAL ENDPOINTS                                       */
/* -------------------------------------------------------------------------- */

export const getPartnerWorkspaceProjects = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const [partner, projects, pendingPayouts, balances] = await Promise.all([
      ConstructionPartner.findById(partnerId).select(
        `${PARTNER_SELECT} bankName accountName accountNumber sortCode`
      ),
      BuildProject.find({
        $or: [{ quotingPartner: partnerId }, { assignedPartner: partnerId }],
      })
        .populate('quotingPartner', PARTNER_SELECT)
        .populate('assignedPartner', PARTNER_SELECT)
        .sort({ updatedAt: -1 }),
      FinancePayoutRequest.find({
        beneficiaryId: partnerId,
        streamId: 'construction-fee',
        stage: { $in: ['INITIATED', 'IN_PROGRESS'] },
      }).lean(),
      getPartnerBalances(partnerId),
    ]);

    return res.status(200).json({
      success: true,
      data: { partner, projects, pendingPayouts, balances },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const submitPartnerThreeTierQuote = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const { tiers, serviceChargePercent, consultantRemarks } = req.body;

    const project = await BuildProject.findOne({
      _id: req.params.id,
      quotingPartner: partnerId,
    })
      .populate('quotingPartner', PARTNER_SELECT)
      .populate('assignedPartner', PARTNER_SELECT);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Assigned consulting brief not found for your firm.',
      });
    }

    if (!tiers || !tiers.base || !tiers.medium || !tiers.exclusive) {
      return res.status(400).json({
        success: false,
        message: 'All 3 tiers (Base, Finished/Medium, Luxury/Exclusive) are required.',
      });
    }

    project.tiers = tiers;
    project.serviceChargePercent = Number(serviceChargePercent) || 12.5;
    project.consultantRemarks = consultantRemarks || '';
    project.evaluatedBudget = Number(tiers.medium.directCost) || 0;
    project.quoteReferenceCode =
      project.quoteReferenceCode || `ESC-NG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    project.quoteSubmittedAt = new Date();
    project.status = 'Partner Quote Submitted';

    await project.save();

    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const respondToAwardedProject = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const { decision } = req.body; // 'ACCEPT' | 'DECLINE'

    const project = await BuildProject.findOne({
      _id: req.params.id,
      assignedPartner: partnerId,
    })
      .populate('quotingPartner', PARTNER_SELECT)
      .populate('assignedPartner', PARTNER_SELECT);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Awarded project not found.' });
    }

    if (decision === 'ACCEPT') {
      project.partnerAcceptanceStatus = 'ACCEPTED_ACTIVE';
      project.status = 'Under Construction';
      if (!project.currentPhase || project.currentPhase === 'Awaiting Partner Assignment') {
        project.currentPhase = 'Site Preparation & Excavation';
      }
    } else {
      project.partnerAcceptanceStatus = 'DECLINED';
    }

    await project.save();
    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const postPartnerSiteUpdate = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const { subject, phase, progressIncrease, message, attachments } = req.body;

    const project = await BuildProject.findOne({
      _id: req.params.id,
      assignedPartner: partnerId,
    })
      .populate('quotingPartner', PARTNER_SELECT)
      .populate('assignedPartner', PARTNER_SELECT);

    if (!project) {
      return res.status(404).json({ success: false, message: 'Active project not found.' });
    }

    const inc = Number(progressIncrease) || 0;
    const nextProgress = Math.min(100, (Number(project.completionPercentage) || 0) + inc);
    const partnerName = project.assignedPartner?.companyName || 'Consulting Partner';

    project.completionPercentage = nextProgress;
    if (phase) project.currentPhase = phase;
    if (nextProgress >= 100) project.status = 'Completed';

    project.siteUpdates.unshift({
      updateId: `UPD-${Math.floor(100 + Math.random() * 900)}`,
      sender: `${partnerName} (${project.assignedPartner?.contactPerson || 'Lead Engineer'})`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      subject,
      phase: phase || project.currentPhase,
      progressIncrease: inc,
      overallProgress: nextProgress,
      message,
      attachments: Array.isArray(attachments) ? attachments : [],
    });

    await project.save();
    return res.status(200).json({ success: true, data: project });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const requestTranche = async (req, res) => {
  try {
    const partnerId = req.user?._id || req.user?.id;
    const [project, partner] = await Promise.all([
      BuildProject.findOne({
        _id: req.params.id,
        $or: [{ assignedPartner: partnerId }, { quotingPartner: partnerId }],
      })
        .populate('quotingPartner', PARTNER_SELECT)
        .populate('assignedPartner', PARTNER_SELECT),
      ConstructionPartner.findById(partnerId),
    ]);

    if (!project || !partner) {
      return res.status(404).json({ success: false, message: 'Project or partner not found.' });
    }

    if (!partner.bankName || !partner.accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'Please configure your corporate bank account in Bank Payout Settings before initiating a payout.',
      });
    }

    const balances = await getPartnerBalances(partnerId);
    const row = balances.projects.find((r) => r.projectId === String(project._id));
    const payableNow = row?.availableToInitiate || 0;

    if (payableNow <= 0) {
      return res.status(400).json({
        success: false,
        message: 'No newly available 10% partner tranche fee to initiate for this project.',
      });
    }

    const requestId = `CNST-WD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const payoutRequest = await FinancePayoutRequest.create({
      requestId,
      streamId: 'construction-fee',
      streamTitle: 'Construction Fee',
      beneficiaryModel: 'ConstructionPartner',
      beneficiaryId: partner._id,
      beneficiaryName: partner.companyName,
      beneficiaryEmail: partner.email,
      beneficiaryPhone: partner.phone,
      beneficiaryCode: partner.regNumber,
      bankName: partner.bankName,
      accountNumber: partner.accountNumber,
      accountDetails: `${partner.bankName} ••• ${partner.accountNumber.slice(-4)} (${partner.accountName || partner.companyName})`,
      feeType: '10% Consulting & Engineering Tranche',
      propertyRef: `${project.ticketId} — ${project.title}`,
      projectId: project._id,
      requestedAmount: payableNow,
      payableAmount: payableNow,
      stage: 'INITIATED',
      notes: `Partner tranche payout initiated for ${project.ticketId} (${partner.accountName || partner.companyName} - ${partner.bankName} ${partner.accountNumber})`,
    });

    await syncConstructionPartnerWallet(partner._id, partner);

    return res.status(201).json({
      success: true,
      message: 'Payout request routed to Finance Portal for authorization.',
      payoutRequest,
      data: project,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const requestPartnerTrancheSettlement = (req, res) =>
  withPartnerLock(req.user?._id || req.user?.id, () => requestTranche(req, res));