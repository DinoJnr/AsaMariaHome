import crypto from 'crypto';
import { SuperBaseWorker } from '../../models/superbaseadmin/SuperBaseWorker.model.js';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import Activity from '../../models/user/Activity.model.js';
import User from '../../models/auth/User.model.js';
import { Workforce } from '../../models/auth/Workforce.model.js';
import { MaintenanceTicket } from '../../models/maintenance/MaintenanceTicket.model.js';
import { ContactInquiry } from '../../models/support/ContactInquiry.model.js';
import {
  FinancePayoutRequest,
  PartnerFinanceWallet,
  OutwardTransaction,
} from '../../models/finance/FinanceLedger.model.js';
import { runInTransaction } from '../../utils/withTransaction.js';
import { uploadBufferToCloudinary, uploadMultipleBuffers } from '../../utils/cloudinaryUpload.js';

const TRADE_PREFIX = {
  plumbing: 'PLM',
  electrical: 'ELE',
  hvac: 'HVC',
  sanitation: 'SAN',
  carpentry: 'CRP',
  general: 'MNT',
};

const normalizeTradeKey = (str = '') => {
  const s = str.toLowerCase();
  if (s.includes('plumb') || s.includes('pipe') || s.includes('water') || s.includes('leak')) return 'plumbing';
  if (s.includes('electr') || s.includes('light') || s.includes('breaker') || s.includes('wiring') || s.includes('power')) return 'electrical';
  if (s.includes('hvac') || s.includes('ac') || s.includes('air') || s.includes('cooling') || s.includes('appliance')) return 'hvac';
  if (s.includes('carpent') || s.includes('door') || s.includes('lock') || s.includes('wood') || s.includes('cabinet')) return 'carpentry';
  if (s.includes('sanit') || s.includes('clean') || s.includes('waste') || s.includes('sewage') || s.includes('pest')) return 'sanitation';
  return 'general';
};

async function verifyStaffPin(req, res) {
  try {
    await verifyTransactionPin(SuperBaseWorker, req.user?._id, req.body?.transactionPin);
    return true;
  } catch (error) {
    pinErrorResponse(res, error);
    return false;
  }
}

async function getOrCreateWorkforceWallet(worker) {
  let wallet = await PartnerFinanceWallet.findOne({ partnerId: worker._id });
  if (!wallet) {
    wallet = await PartnerFinanceWallet.create({
      partnerModel: 'Workforce',
      partnerId: worker._id,
      availableBalance: 0,
      totalPaidOut: 0,
      bankName: worker.bankName || 'GTBank',
      accountNumber: worker.accountNumber || 'On File',
      accountName: worker.accountName || worker.name,
    });
  }
  return wallet;
}

// ============================================================================
// A. TENANT PORTAL ENDPOINTS
// ============================================================================
export const getTenantMaintenanceOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [activities, tickets] = await Promise.all([
      Activity.find({
        user: userId,
        kind: 'Rental',
        status: { $in: ['Active', 'In Escrow'] },
      })
        .populate('property', 'title location address category listingType images')
        .sort({ createdAt: -1 }),
      MaintenanceTicket.find({ tenant: userId })
        .populate('assignedWorker', 'name phone serviceCategory companyName')
        .sort({ createdAt: -1 }),
    ]);

    const activeLeases = activities
      .filter((act) => {
        const cat = (act.property?.category || act.category || '').toLowerCase();
        const lType = (act.property?.listingType || '').toLowerCase();
        return cat === 'residential' && lType !== 'sale';
      })
      .map((act) => ({
        activityId: act._id,
        activityRef: act.activityId,
        propertyId: act.property?._id,
        propertyTitle: act.property?.title || act.title,
        propertyAddress: act.property?.location || act.location,
        propertyImage: act.property?.images?.[0] || '',
        cautionBalance: act.cautionFee || 0,
        status: act.status,
      }));

    return res.status(200).json({ success: true, activeLeases, tickets });
  } catch (error) {
    next(error);
  }
};

export const createTenantMaintenanceRequest = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { activityId, issueCategory, urgency, description } = req.body || {};

    if (!activityId || !issueCategory || !description) {
      return res.status(400).json({
        success: false,
        message: 'Active residential lease, issue category, and description are required.',
      });
    }

    const activity = await Activity.findOne({
      _id: activityId,
      user: userId,
      kind: 'Rental',
    }).populate('property');

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Eligible residential rental lease not found.',
      });
    }

    try {
      await verifyTransactionPin(User, userId, req.body?.pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }

    const uploadedPhotos = await uploadMultipleBuffers(
      req.files || [],
      'asamaria/maintenance/tenant-faults'
    );

    const tradeKey = normalizeTradeKey(issueCategory);
    const prefix = TRADE_PREFIX[tradeKey] || 'MNT';

    const ticket = await MaintenanceTicket.create({
      ticketId: `MNT-2026-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      jobId: `JOB-${prefix}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      tenant: userId,
      activity: activity._id,
      property: activity.property?._id || activity.property,
      tenantName: req.user.name,
      tenantEmail: req.user.email,
      tenantPhone: req.user.phone || '',
      propertyTitle: activity.property?.title || activity.title,
      propertyAddress: activity.property?.location || activity.location,
      tradeKey,
      issueCategory,
      urgency: ['NORMAL', 'HIGH', 'URGENT'].includes(urgency) ? urgency : 'NORMAL',
      description,
      tenantFaultPhotos: uploadedPhotos,
      status: 'SUBMITTED',
    });

    return res.status(201).json({
      success: true,
      message: 'Maintenance request submitted to AsaMaria Property Care.',
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// B. PROPERTY CARE ADMIN DESK ENDPOINTS
// ============================================================================
export const getAdminPropertyCareOverview = async (req, res, next) => {
  try {
    const [rentalCount, tickets, workers, inquiries] = await Promise.all([
      Activity.countDocuments({
        kind: 'Rental',
        category: 'residential',
        status: { $in: ['Active', 'In Escrow'] },
      }),
      MaintenanceTicket.find({})
        .populate('activity', 'cautionFee activityId status')
        .populate('assignedWorker', 'name phone email serviceCategory companyName')
        .sort({ updatedAt: -1 }),
      Workforce.find({
        isVerified: true,
        status: { $in: ['active', 'Active', 'ACTIVE'] },
      })
        .select('-password')
        .sort({ createdAt: -1 }),
      ContactInquiry.find({}).sort({ createdAt: -1 }),
    ]);

    const activeJobCounts = {};
    const completedJobCounts = {};
    tickets.forEach((t) => {
      if (!t.assignedWorker) return;
      const wId = t.assignedWorker._id.toString();
      if (t.status === 'COMPLETED_AND_PAID') {
        completedJobCounts[wId] = (completedJobCounts[wId] || 0) + 1;
      } else if (t.status !== 'REJECTED_BY_ADMIN') {
        activeJobCounts[wId] = (activeJobCounts[wId] || 0) + 1;
      }
    });

    const specialists = workers.map((w) => {
      const idStr = w._id.toString();
      const activeJobs = activeJobCounts[idStr] || 0;
      const maxJobs = w.maxJobs || 5;
      const dutyAvailability =
        w.dutyStatus === 'Off Duty' || activeJobs >= maxJobs
          ? 'unavailable'
          : w.dutyStatus === 'On Site' || activeJobs >= 3
          ? 'busy'
          : 'available';

      const primaryTradeKey = normalizeTradeKey(w.serviceCategory);
      const extraTradeKeys = (w.trades || []).map((tr) =>
        normalizeTradeKey(tr.tradeKey || tr.tradeName)
      );
      const tradeKeys = Array.from(new Set([primaryTradeKey, ...extraTradeKeys]));

      return {
        id: idStr,
        name: w.companyName || w.name,
        leadTechnician: w.name,
        tradeKey: primaryTradeKey,
        tradeKeys,
        category: w.serviceCategory,
        phone: w.phone,
        email: w.email,
        areas: w.areas?.length ? w.areas : ['Lekki', 'Victoria Island', 'Ikoyi', 'Ikeja'],
        rating: w.rating || 4.9,
        completedJobs: completedJobCounts[idStr] || 0,
        activeJobs,
        maxJobs,
        dutyStatus: w.dutyStatus || 'Available',
        availability: dutyAvailability,
        verified: Boolean(w.isVerified),
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        listedRentals: rentalCount,
        pendingRequestsCount: tickets.filter((t) => t.status === 'SUBMITTED').length,
        readyToDispatchCount: tickets.filter((t) => t.status === 'ACCEPTED_AWAITING_DISPATCH').length,
        activeDispatchedCount: tickets.filter((t) =>
          [
            'DISPATCHED_PENDING_WORKER',
            'ON_SITE_INSPECTION',
            'QUOTED_PENDING_MATERIAL_PAY',
            'MATERIAL_FUNDED_PURCHASING',
            'EXECUTING_WORK',
            'AWAITING_ADMIN_SIGN_OFF',
          ].includes(t.status)
        ).length,
        pendingInquiriesCount: inquiries.filter((i) => i.status === 'PENDING').length,
      },
      tickets,
      specialists,
      inquiries,
    });
  } catch (error) {
    next(error);
  }
};

export const adminReviewTicket = async (req, res, next) => {
  try {
    const ticket = await MaintenanceTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    if (req.body?.decision === 'REJECT') {
      ticket.status = 'REJECTED_BY_ADMIN';
    } else {
      ticket.status = 'ACCEPTED_AWAITING_DISPATCH';
      ticket.acceptedByAdminAt = new Date();
    }

    await ticket.save();
    return res.status(200).json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

export const adminDispatchSpecialist = async (req, res, next) => {
  try {
    const { workerId, priority, scheduledDate, adminNote } = req.body || {};

    const [ticket, worker] = await Promise.all([
      MaintenanceTicket.findById(req.params.id),
      Workforce.findById(workerId),
    ]);

    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    if (!worker) return res.status(404).json({ success: false, message: 'Field specialist not found.' });

    ticket.assignedWorker = worker._id;
    ticket.assignmentId = ticket.assignmentId || `ASN-2026-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    ticket.priority = priority || ticket.urgency || 'NORMAL';
    ticket.scheduledDate = scheduledDate || new Date().toISOString().split('T')[0];
    ticket.adminNote = adminNote || '';
    ticket.dispatchedAt = new Date();
    ticket.status = 'DISPATCHED_PENDING_WORKER';

    await ticket.save();

    const populated = await MaintenanceTicket.findById(ticket._id)
      .populate('activity', 'cautionFee activityId status')
      .populate('assignedWorker', 'name phone email serviceCategory companyName');

    return res.status(200).json({
      success: true,
      message: `Dispatched to ${worker.companyName || worker.name}.`,
      ticket: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const adminApproveMaterialFee = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const ticket = await runInTransaction(async (session) => {
      const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode });

      // Claim the ticket first: a second click or a second staff member finds nothing to claim
      const claimed = await MaintenanceTicket.findOneAndUpdate(
        {
          _id: req.params.id,
          materialFeeStatus: { $ne: 'MATERIAL_FEE_PAID' },
          status: { $ne: 'COMPLETED_AND_PAID' },
        },
        {
          $set: {
            materialFeeStatus: 'MATERIAL_FEE_PAID',
            materialPaidAt: new Date(),
            status: 'MATERIAL_FUNDED_PURCHASING',
          },
        },
        { new: true, session }
      )
        .populate('assignedWorker')
        .populate('activity');

      if (!claimed) {
        const exists = await MaintenanceTicket.exists({ _id: req.params.id }).session(session);
        throw exists
          ? fail(409, 'Materials for this job are already paid or the job is closed.')
          : fail(404, 'Ticket not found.');
      }

      const materialCost = Number(claimed.materialSubtotal || 0);
      if (claimed.activity && materialCost > 0) {
        const debited = await Activity.findOneAndUpdate(
          { _id: claimed.activity._id, cautionFee: { $gte: materialCost } },
          { $inc: { cautionFee: -materialCost } },
          { new: true, session }
        );
        if (!debited) {
          throw fail(400, `Insufficient tenant caution fee. Required: ₦${materialCost.toLocaleString()}.`);
        }
      }

      if (claimed.materialFinanceRequestId) {
        const request = await FinancePayoutRequest.findOne({
          requestId: claimed.materialFinanceRequestId,
        }).session(session);
        if (request?.stage === 'REJECTED') {
          throw fail(409, 'Finance rejected this material request.');
        }
        if (request && request.stage !== 'PAID') {
          await FinancePayoutRequest.updateOne(
            { _id: request._id },
            {
              $set: {
                stage: 'PAID',
                paidAt: new Date(),
                processedBy: req.user?.email || 'Property Care & Treasury',
              },
            },
            { session }
          );
        }
      }

      return claimed;
    });

    return res.status(200).json({
      success: true,
      message: 'Material fee deducted from tenant caution escrow and unlocked for specialist.',
      ticket,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const adminCompleteAndAutoPayWorkmanship = async (req, res, next) => {
  try {
    const pinOk = await verifyStaffPin(req, res);
    if (!pinOk) return;

    const result = await runInTransaction(async (session) => {
      const ticket = await MaintenanceTicket.findOneAndUpdate(
        { _id: req.params.id, status: { $ne: 'COMPLETED_AND_PAID' } },
        {
          $set: {
            status: 'COMPLETED_AND_PAID',
            completionStatus: 'COMPLETED_AND_PAID',
            completedAt: new Date(),
          },
        },
        { new: true, session }
      )
        .populate('assignedWorker')
        .populate('activity');

      if (!ticket) {
        const exists = await MaintenanceTicket.exists({ _id: req.params.id }).session(session);
        const err = new Error(
          exists ? 'Ticket already completed and settled.' : 'Ticket not found.'
        );
        err.statusCode = exists ? 409 : 404;
        throw err;
      }

      const materialCost = Number(ticket.materialSubtotal || 0);
      const laborGross = Number(ticket.grossWorkmanship || 0);
      const totalBill = materialCost + laborGross;
      const netLabor = Number(ticket.netWorkmanship || 0);
      const platformCut = Number(ticket.platformFee || 0);

      const amountToDeductNow =
        ticket.materialFeeStatus === 'MATERIAL_FEE_PAID' ? laborGross : totalBill;

      if (ticket.activity && amountToDeductNow > 0) {
        const debited = await Activity.findOneAndUpdate(
          { _id: ticket.activity._id, cautionFee: { $gte: amountToDeductNow } },
          { $inc: { cautionFee: -amountToDeductNow } },
          { new: true, session }
        );
        if (!debited) {
          const err = new Error(
            `Insufficient tenant caution fee for this deduction (₦${amountToDeductNow.toLocaleString()}).`
          );
          err.statusCode = 400;
          throw err;
        }
      }

      if (ticket.assignedWorker && netLabor > 0) {
        let wallet = await PartnerFinanceWallet.findOne({
          partnerId: ticket.assignedWorker._id,
        }).session(session);
        if (!wallet) {
          [wallet] = await PartnerFinanceWallet.create(
            [
              {
                partnerModel: 'Workforce',
                partnerId: ticket.assignedWorker._id,
                availableBalance: 0,
                totalPaidOut: 0,
                bankName: ticket.assignedWorker.bankName || 'GTBank',
                accountNumber: ticket.assignedWorker.accountNumber || 'On File',
                accountName: ticket.assignedWorker.accountName || ticket.assignedWorker.name,
              },
            ],
            { session }
          );
        }
        await PartnerFinanceWallet.updateOne(
          { _id: wallet._id },
          { $inc: { availableBalance: netLabor } },
          { session }
        );
      }

      await OutwardTransaction.create(
        [
          {
            txnId: `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            propertyId: ticket.jobId,
            propertyObjectId: ticket.property || null,
            propertyName: ticket.propertyTitle,
            description: `${ticket.issueCategory} (${ticket.jobId}) — Materials + Workmanship`,
            deductionType: 'SINGLE_TENANT',
            providerName:
              ticket.assignedWorker?.companyName ||
              ticket.assignedWorker?.name ||
              'Field Specialist',
            providerGmail: ticket.assignedWorker?.email || 'workforce@asamaria.com',
            grossInvoice: totalBill,
            tenantDebitedTotal: totalBill,
            providerNetPaid: materialCost + netLabor,
            platformFeeEarned: platformCut,
            affectedTenants: [
              {
                userId: ticket.tenant,
                activityId: ticket.activity?._id,
                name: ticket.tenantName,
                debitedAmount: totalBill,
              },
            ],
            status: 'COMPLETED',
          },
        ],
        { session }
      );

      ticket.cautionDeductedTotal = totalBill;
      await ticket.save({ session });

      return { ticket, amountToDeductNow, netLabor };
    });

    return res.status(200).json({
      success: true,
      message: `Job marked complete. Deducted ₦${result.amountToDeductNow.toLocaleString()} from caution escrow and auto-credited ₦${result.netLabor.toLocaleString()} workmanship.`,
      ticket: result.ticket,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    next(error);
  }
};// ============================================================================
// C. FIELD SERVICE WORKER PORTAL ENDPOINTS
// ============================================================================
export const getWorkerPortalOverview = async (req, res, next) => {
  try {
    const workerId = req.user._id;
    const worker = await Workforce.findById(workerId).select('-password +transactionPin');
    if (!worker) return res.status(404).json({ success: false, message: 'Specialist not found.' });

    const hasPin = Boolean(worker.transactionPin);
    const workerObj = worker.toObject();
    delete workerObj.transactionPin;
    workerObj.hasPin = hasPin;

    const [wallet, jobs, payoutRequests] = await Promise.all([
      getOrCreateWorkforceWallet(worker),
      MaintenanceTicket.find({
        assignedWorker: workerId,
        status: { $ne: 'REJECTED_BY_ADMIN' },
      }).sort({ updatedAt: -1 }),
      FinancePayoutRequest.find({
        streamId: 'fieldwork-force',
        beneficiaryId: workerId,
      }).sort({ createdAt: -1 }),
    ]);

    const completedJobs = jobs.filter((j) => j.status === 'COMPLETED_AND_PAID');
    const activeJobs = jobs.filter((j) => j.status !== 'COMPLETED_AND_PAID');

    return res.status(200).json({
      success: true,
      worker: workerObj,
      wallet: {
        availableBalance: wallet.availableBalance || 0,
        pendingWorkmanship: activeJobs.reduce((sum, j) => sum + (j.netWorkmanship || 0), 0),
        totalEarned: Math.max(
          completedJobs.reduce((sum, j) => sum + (j.netWorkmanship || 0), 0),
          wallet.totalPaidOut || 0
        ),
        completedJobsCount: completedJobs.length,
        bankName: wallet.bankName,
        accountNumber: wallet.accountNumber,
        accountName: wallet.accountName,
      },
      jobs,
      payoutRequests,
    });
  } catch (error) {
    next(error);
  }
};

export const workerJobDecision = async (req, res, next) => {
  try {
    const ticket = await MaintenanceTicket.findOne({ _id: req.params.id, assignedWorker: req.user._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Directive not found.' });

    if (req.body?.decision === 'reject') {
      ticket.assignedWorker = null;
      ticket.status = 'ACCEPTED_AWAITING_DISPATCH';
      ticket.adminNote = `${ticket.adminNote} [Specialist declined — please reassign]`.trim();
    } else {
      ticket.status = 'ON_SITE_INSPECTION';
    }

    await ticket.save();
    return res.status(200).json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

export const workerUploadInspectionPhotos = async (req, res, next) => {
  try {
    const ticket = await MaintenanceTicket.findOne({ _id: req.params.id, assignedWorker: req.user._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Directive not found.' });

    const urls = await uploadMultipleBuffers(req.files || [], 'asamaria/maintenance/worker-inspection');
    ticket.agentInspectionPhotos.push(...urls);
    await ticket.save();
    return res.status(200).json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

export const workerSubmitQuotation = async (req, res, next) => {
  try {
    const { materialItems = [], serviceCharge, inspectionNotes } = req.body || {};

    const ticket = await MaintenanceTicket.findOne({ _id: req.params.id, assignedWorker: req.user._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Directive not found.' });

    const cleanItems = materialItems
      .filter((i) => i.name && Number(i.qty) > 0)
      .map((i) => ({ name: i.name.trim(), qty: Number(i.qty), price: Number(i.price) || 0 }));

    const materialSubtotal = cleanItems.reduce((sum, i) => sum + i.qty * i.price, 0);
    const grossWorkmanship = Number(serviceCharge) || 0;
    const platformFee = Math.round(grossWorkmanship * 0.05 * 100) / 100;
    const netWorkmanship = Math.round((grossWorkmanship - platformFee) * 100) / 100;

    const finReqId = `FWF-MAT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const wallet = await getOrCreateWorkforceWallet(req.user);

    await FinancePayoutRequest.create({
      requestId: finReqId,
      streamId: 'fieldwork-force',
      streamTitle: 'Fieldwork Force Fee',
      beneficiaryModel: 'Workforce',
      beneficiaryId: req.user._id,
      beneficiaryName: req.user.name,
      beneficiaryEmail: req.user.email,
      beneficiaryPhone: req.user.phone,
      beneficiaryCode: ticket.jobId,
      specialtyOrAgency: req.user.serviceCategory,
      bankName: wallet.bankName,
      accountNumber: wallet.accountNumber,
      accountDetails: `${wallet.bankName} ••• ${wallet.accountNumber.slice(-4)}`,
      feeType: `Material Fee Disbursement (${ticket.jobId})`,
      propertyRef: ticket.propertyTitle,
      activityId: ticket.activity,
      requestedAmount: materialSubtotal,
      payableAmount: materialSubtotal,
      stage: 'INITIATED',
      notes: `Caution Escrow Material Fee for ${ticket.jobId}: ${inspectionNotes || ticket.issueCategory}`,
    });

    ticket.materialItems = cleanItems;
    ticket.materialSubtotal = materialSubtotal;
    ticket.grossWorkmanship = grossWorkmanship;
    ticket.platformFee = platformFee;
    ticket.netWorkmanship = netWorkmanship;
    ticket.inspectionNotes = inspectionNotes || '';
    ticket.materialFeeStatus = 'PENDING_FINANCE';
    ticket.materialFinanceRequestId = finReqId;
    ticket.status = 'QUOTED_PENDING_MATERIAL_PAY';

    await ticket.save();
    return res.status(200).json({
      success: true,
      message: 'Quotation submitted. Material fee request routed to Finance.',
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

export const workerUploadPurchaseReceipts = async (req, res, next) => {
  try {
    const ticket = await MaintenanceTicket.findOne({ _id: req.params.id, assignedWorker: req.user._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Directive not found.' });

    const [receiptUrls, itemUrls] = await Promise.all([
      uploadMultipleBuffers(req.files?.receiptPhotos || [], 'asamaria/maintenance/receipts'),
      uploadMultipleBuffers(req.files?.purchasedItemsPhotos || [], 'asamaria/maintenance/purchased-items'),
    ]);

    if (receiptUrls.length) ticket.receiptPhotos.push(...receiptUrls);
    if (itemUrls.length) ticket.purchasedItemsPhotos.push(...itemUrls);
    if (req.body.purchaseNotes) ticket.purchaseNotes = req.body.purchaseNotes;

    ticket.status = 'EXECUTING_WORK';
    await ticket.save();
    return res.status(200).json({ success: true, message: 'Purchase receipts & material photos saved.', ticket });
  } catch (error) {
    next(error);
  }
};

export const workerSubmitCompletionProof = async (req, res, next) => {
  try {
    const ticket = await MaintenanceTicket.findOne({ _id: req.params.id, assignedWorker: req.user._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Directive not found.' });

    if (req.files?.beforePhoto?.[0]) {
      ticket.beforePhoto = await uploadBufferToCloudinary(
        req.files.beforePhoto[0].buffer,
        'asamaria/maintenance/before-after'
      );
    }
    if (req.files?.afterPhoto?.[0]) {
      ticket.afterPhoto = await uploadBufferToCloudinary(
        req.files.afterPhoto[0].buffer,
        'asamaria/maintenance/before-after'
      );
    }

    ticket.executionNotes = req.body.executionNotes || ticket.executionNotes;
    ticket.status = 'AWAITING_ADMIN_SIGN_OFF';
    ticket.completionStatus = 'AWAITING_ADMIN_CALL_SIGN_OFF';

    await ticket.save();
    return res.status(200).json({
      success: true,
      message: 'Completion proof submitted to Admin for tenant verification call.',
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

export const workerRequestWithdrawal = async (req, res, next) => {
  try {
    const amount = Number(req.body?.amount);
    const { bankName, accountNumber, accountName, pin } = req.body || {};

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Enter a valid withdrawal amount.' });
    }

    try {
      await verifyTransactionPin(Workforce, req.user._id, pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }

    const wallet = await getOrCreateWorkforceWallet(req.user);
    if (amount > wallet.availableBalance) {
      return res.status(400).json({
        success: false,
        message: 'Requested amount exceeds available wallet balance.',
      });
    }

    if (bankName) wallet.bankName = bankName;
    if (accountNumber) wallet.accountNumber = accountNumber;
    if (accountName) wallet.accountName = accountName;
    await wallet.save();

    const payout = await FinancePayoutRequest.create({
      requestId: `FWF-WD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      streamId: 'fieldwork-force',
      streamTitle: 'Fieldwork Force Fee',
      beneficiaryModel: 'Workforce',
      beneficiaryId: req.user._id,
      beneficiaryName: req.user.name,
      beneficiaryEmail: req.user.email,
      beneficiaryPhone: req.user.phone,
      specialtyOrAgency: req.user.serviceCategory,
      bankName: wallet.bankName,
      accountNumber: wallet.accountNumber,
      accountDetails: `${wallet.bankName} ••• ${wallet.accountNumber.slice(-4)}`,
      feeType: 'Artisan Wallet Withdrawal',
      propertyRef: 'Fieldwork Earnings Wallet',
      requestedAmount: amount,
      payableAmount: amount,
      stage: 'INITIATED',
      notes: 'Field specialist bank withdrawal request',
    });

    return res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted to Treasury.',
      payout,
      availableBalance: wallet.availableBalance,
    });
  } catch (error) {
    next(error);
  }
};

export const workerUpdateProfile = async (req, res, next) => {
  try {
    const worker = await Workforce.findById(req.user._id);
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found.' });

    const { companyName, phone, email, trades, bankName, accountNumber, accountName } = req.body || {};
    if (companyName !== undefined) worker.companyName = companyName;
    if (phone) worker.phone = phone;
    if (email) worker.email = email.toLowerCase().trim();
    if (bankName !== undefined) worker.bankName = bankName;
    if (accountNumber !== undefined) worker.accountNumber = accountNumber;
    if (accountName !== undefined) worker.accountName = accountName;

    if (trades) {
      const parsedTrades = typeof trades === 'string' ? JSON.parse(trades) : trades;
      const certFiles = req.files?.workmanshipCerts || req.files?.tradeCertificates || [];
      const uploadedCertUrls = certFiles.length
        ? await uploadMultipleBuffers(certFiles, 'asamaria/workforce/certificates')
        : [];

      let certIdx = 0;
      worker.trades = parsedTrades.map((t) => {
        const nextTrade = { ...t, tradeKey: normalizeTradeKey(t.tradeKey || t.tradeName) };
        if (t.hasNewCertFile && uploadedCertUrls[certIdx]) {
          nextTrade.workmanshipCertUrl = uploadedCertUrls[certIdx];
          nextTrade.workmanshipCertName = certFiles[certIdx]?.originalname || 'Certificate';
          certIdx += 1;
        }
        return nextTrade;
      });
    }

    if (req.files?.governmentId?.[0]) {
      const file = req.files.governmentId[0];
      worker.governmentIdUrl = await uploadBufferToCloudinary(file.buffer, 'asamaria/workforce/kyc');
      worker.governmentIdName = file.originalname;
    }

    await worker.save();

    if (bankName || accountNumber || accountName) {
      const wallet = await getOrCreateWorkforceWallet(worker);
      if (bankName) wallet.bankName = bankName;
      if (accountNumber) wallet.accountNumber = accountNumber;
      if (accountName) wallet.accountName = accountName;
      await wallet.save();
    }

    return res.status(200).json({ success: true, message: 'Multi-trade credentials saved.', worker });
  } catch (error) {
    next(error);
  }
};

export const workerUpdateDutyStatus = async (req, res, next) => {
  try {
    const { dutyStatus } = req.body || {};
    if (!['Available', 'On Site', 'Off Duty'].includes(dutyStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid duty status.' });
    }

    const worker = await Workforce.findByIdAndUpdate(
      req.user._id,
      { $set: { dutyStatus } },
      { new: true }
    ).select('-password');

    if (!worker) return res.status(404).json({ success: false, message: 'Specialist not found.' });
    return res.status(200).json({ success: true, dutyStatus: worker.dutyStatus, worker });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// D. CONTACT INQUIRIES ENDPOINTS
// ============================================================================
export const getContactInquiries = async (req, res, next) => {
  try {
    const inquiries = await ContactInquiry.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, inquiries });
  } catch (error) {
    next(error);
  }
};

export const createContactInquiry = async (req, res, next) => {
  try {
    const { name, email, phone, propertyType, budget, location, message } = req.body || {};
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Name, email, and message are required.' });
    }
    const inquiry = await ContactInquiry.create({
      inquiryId: `CNT-2026-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || '',
      propertyType: propertyType?.trim() || 'General Inquiry',
      budget: budget?.trim() || 'N/A',
      location: location?.trim() || 'N/A',
      message: message.trim(),
    });
    return res.status(201).json({ success: true, inquiry });
  } catch (error) {
    next(error);
  }
};

export const replyToContactInquiry = async (req, res, next) => {
  try {
    const { replyMessage } = req.body || {};
    if (!replyMessage?.trim()) {
      return res.status(400).json({ success: false, message: 'Reply message is required.' });
    }

    const inquiry = await ContactInquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ success: false, message: 'Inquiry not found.' });

    inquiry.replyHistory.push({
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      sender: req.user?.name || req.user?.fullName || 'AsaMaria Desk Marketer',
      text: replyMessage.trim(),
    });
    inquiry.status = 'SORTED';
    await inquiry.save();

    return res.status(200).json({ success: true, inquiry });
  } catch (error) {
    next(error);
  }
};