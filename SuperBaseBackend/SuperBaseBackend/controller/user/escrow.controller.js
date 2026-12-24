// controllers/user/escrow.controller.js
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Property } from '../../models/agent/Property.model.js';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import User from '../../models/auth/User.model.js';
import Agent from '../../models/auth/Agent.model.js';
import Activity from '../../models/user/Activity.model.js';
import { legalPlatformShare } from '../../utils/legalFee.js';

const CAUTION_RATE_PERCENT = 9; // refundable caution fee on rentals / short-lets
const MAX_AGENCY_RATE = 9;
const PLATFORM_CUT_PERCENT = 5; // AsaMaria keeps 5% of the agency fee; the agent gets the other 95%

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const getUserId = (req) => req.user?._id || req.user?.id;
const makeRef = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

function buildBreakdown(property) {
  const isRental = property.listingType === 'Rent' || property.listingType === 'Shortlet';
  const propertyPrice = Number(property.price) || 0;
  const agencyRate = Math.min(Math.max(property.agencyFeePercentage ?? 9, 0), MAX_AGENCY_RATE);
  const agencyFee = round2((propertyPrice * agencyRate) / 100);
  const cautionRate = isRental ? CAUTION_RATE_PERCENT : 0;
  const cautionFee = isRental ? round2((propertyPrice * cautionRate) / 100) : 0;
  const total = round2(propertyPrice + agencyFee + cautionFee);
  return { isRental, propertyPrice, agencyRate, agencyFee, cautionRate, cautionFee, total };
}

function toClientActivity(doc) {
  const a = doc.toObject ? doc.toObject() : doc;
  const assigned = a.assignmentStatus === 'Assigned';
  const hasPass = a.accessPass && a.accessPass.passCode;
  return {
    _id: a._id,
    activityId: a.activityId,
    property: a.property,
    kind: a.kind,
    title: a.title,
    location: a.location,
    image: a.image,
    category: a.category,
    listingType: a.listingType,
    propertyPrice: a.propertyPrice,
    agencyFee: a.agencyFee,
    cautionFee: a.cautionFee,
    totalPaid: a.totalPaid,
    status: a.status,
    assignmentStatus: a.assignmentStatus,
    legalFee: a.legalFee,
    legalFeeStatus: a.legalFeeStatus,
    legalFeePaidAt: a.legalFeePaidAt,
    createdAt: a.createdAt,
    lawyer: assigned && a.lawyer?.name ? a.lawyer : null,
    accessPass: hasPass ? a.accessPass : null,
  };
}

/**
 * Pays the listing agent their share of the agency fee into availableBalance.
 * Claim-then-credit, so it can never pay twice. Failures are logged (activity.agentCredited stays false)
 * and never break the buyer's payment.
 */
async function creditAgentCommission(activity, property, clientName) {
  const net = activity.agentEarning;
  if (!(net > 0)) return;

  const claimed = await Activity.findOneAndUpdate(
    { _id: activity._id, agentCredited: false },
    { $set: { agentCredited: true } }
  );
  if (!claimed) return;

  try {
    const isRental = activity.listingType === 'Rent' || activity.listingType === 'Shortlet';
    const result = await Agent.updateOne(
      { _id: property.agent },
      {
        $inc: { availableBalance: net, totalRevenue: net },
        $push: {
          transactions: {
            txRef: makeRef('TX'),
            title: `${isRental ? 'Rental' : 'Sale'} commission: ${activity.title}`,
            category: isRental ? 'Rental Lease Fee' : 'Sale Commission',
            amount: net,
            type: 'credit',
            status: 'Completed',
            dealPrice: activity.propertyPrice,
            commissionRate: Math.min(Math.max(property.agencyFeePercentage ?? 9, 0), MAX_AGENCY_RATE),
            clientName: clientName || '',
            location: activity.location,
            remarks: `Agency fee less ${PLATFORM_CUT_PERCENT}% platform charge (ref ${activity.activityId})`,
          },
        },
      }
    );
    if (result.matchedCount === 0) throw new Error('Agent not found');
  } catch (err) {
    console.error(`Agent commission credit failed for ${activity.activityId}:`, err);
    await Activity.updateOne({ _id: activity._id }, { $set: { agentCredited: false } });
  }
}

const loadClientActivity = async (id) =>
  toClientActivity(await Activity.findById(id));

/**
 * @route GET /user/escrow/quote/:propertyId
 * Server-side price breakdown + wallet balance, so the UI never calculates money on its own.
 */
export const getEscrowQuote = async (req, res) => {
  try {
    const { propertyId } = req.params;
    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({ success: false, message: 'Invalid property ID' });
    }
    const property = await Property.findById(propertyId);
    if (!property || property.isListed === false) {
      return res.status(404).json({ success: false, message: 'Property not found or unavailable' });
    }
    if (property.status !== 'Active') {
      return res.status(409).json({ success: false, message: 'This property is no longer available' });
    }

    const user = await User.findById(getUserId(req)).select('walletBalance');
    const breakdown = buildBreakdown(property);
    const walletBalance = user?.walletBalance || 0;

    return res.status(200).json({
      success: true,
      data: {
        propertyId: property._id,
        title: property.title,
        listingType: property.listingType,
        ...breakdown,
        walletBalance,
        canAfford: walletBalance >= breakdown.total,
      },
    });
  } catch (error) {
    console.error('getEscrowQuote error:', error);
    return res.status(500).json({ success: false, message: 'Could not prepare payment quote' });
  }
};

/**
 * @route POST /user/escrow/initiate   body: { propertyId }
 * Debits the wallet, locks the caution fee (rentals), creates the Activity.
 */
export const initiateEscrow = async (req, res) => {
  const userId = getUserId(req);
  const { propertyId } = req.body;

  if (!mongoose.isValidObjectId(propertyId)) {
    return res.status(400).json({ success: false, message: 'Invalid property ID' });
  }

  const releaseProperty = () =>
    Property.updateOne({ _id: propertyId, status: 'Under Escrow' }, { $set: { status: 'Active' } });

  try {
    // 1. Atomically reserve the property so two buyers can't pay for the same one
    try {
      await verifyTransactionPin(User, userId, req.body?.pin);
    } catch (error) {
      return pinErrorResponse(res, error);
    }
    const property = await Property.findOneAndUpdate(
      { _id: propertyId, status: 'Active', isListed: { $ne: false } },
      { $set: { status: 'Under Escrow' } },
      { new: true }
    );
    if (!property) {
      const exists = await Property.exists({ _id: propertyId });
      return res.status(exists ? 409 : 404).json({
        success: false,
        message: exists ? 'This property is no longer available' : 'Property not found',
      });
    }

    const b = buildBreakdown(property);
    const activityId = makeRef('ACT');
    const paymentRef = makeRef('TX');
    const cautionRef = makeRef('TX');
    const isShortlet = property.listingType === 'Shortlet';

    const transactions = [
      {
        txRef: paymentRef,
        title: `${b.isRental ? 'Rent' : 'Purchase'} payment: ${property.title}`,
        category: b.isRental ? 'Rent Payment' : 'Property Purchase',
        amount: round2(b.propertyPrice + b.agencyFee),
        type: 'debit',
        status: 'In Escrow',
      },
    ];
    const push = { transactions: { $each: transactions } };

    if (b.isRental) {
      transactions.push({
        txRef: cautionRef,
        title: `Caution fee (${b.cautionRate}%): ${property.title}`,
        category: 'Caution Fee Lock',
        amount: b.cautionFee,
        type: 'debit',
        status: 'In Escrow',
      });
      push.cautionEscrows = {
        bookingId: activityId,
        propertyTitle: property.title,
        category: isShortlet ? 'Short-Let' : 'House Rental',
        cautionAmount: b.cautionFee,
        status: 'Active Tenancy',
        inspectionWindowHours: isShortlet ? 4 : 72,
      };
    }

    // 2. Atomic wallet debit: only succeeds if the balance covers the total
    const user = await User.findOneAndUpdate(
      { _id: userId, $expr: { $gte: [{ $subtract: ['$walletBalance', { $ifNull: ['$pendingWithdrawal', 0] }] }, b.total] } },
      { $inc: { walletBalance: -b.total }, $push: push },
      { new: true }
    ).select('walletBalance name');

    if (!user) {
      await releaseProperty();
      const current = await User.findById(userId).select('walletBalance');
      return res.status(400).json({
        success: false,
        code: 'INSUFFICIENT_FUNDS',
        message: 'Insufficient wallet balance. Please top up and try again.',
        data: { required: b.total, walletBalance: current?.walletBalance || 0 },
      });
    }

    const platformFee = round2((b.agencyFee * PLATFORM_CUT_PERCENT) / 100);
    const agentEarning = round2(b.agencyFee - platformFee);

    // 3. Create the ledger entry (refund + release if it fails)
    let activity;
    try {
      activity = await Activity.create({
        activityId,
        user: userId,
        property: property._id,
        kind: property.listingType === 'Sale' ? 'Purchase' : isShortlet ? 'Short-Let' : 'Rental',
        title: property.title,
        location: property.location,
        image: property.images?.[0] || '',
        category: property.category,
        listingType: property.listingType,
        propertyPrice: b.propertyPrice,
        agencyFee: b.agencyFee,
        cautionFee: b.cautionFee,
        totalPaid: b.total,
        platformFee,
        agentEarning,
        paymentRef,
        // Rentals: we handle the lawyer assignment automatically. Purchases: user requests it from the ledger.
        assignmentStatus: b.isRental ? 'Pending' : 'Not Requested',
      });
    } catch (createErr) {
      console.error('Activity create failed, refunding:', createErr);
      await User.updateOne(
        { _id: userId },
        {
          $inc: { walletBalance: b.total },
          $pull: { transactions: { txRef: { $in: [paymentRef, cautionRef] } }, cautionEscrows: { bookingId: activityId } },
        }
      );
      await releaseProperty();
      return res.status(500).json({ success: false, message: 'Payment could not be completed. You were not charged.' });
    }

    // 4. Pay the listing agent their share (shows in their wallet's available balance)
    await creditAgentCommission(activity, property, user.name);

    return res.status(201).json({
      success: true,
      message: 'Payment secured in escrow',
      data: { activity: await loadClientActivity(activity._id), walletBalance: user.walletBalance },
    });
  } catch (error) {
    console.error('initiateEscrow error:', error);
    await releaseProperty().catch(() => {});
    return res.status(500).json({ success: false, message: 'Server error while processing payment' });
  }
};

/** @route GET /user/activities */
export const getMyActivities = async (req, res) => {
  try {
    const activities = await Activity.find({ user: getUserId(req) })
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: activities.length, data: activities.map(toClientActivity) });
  } catch (error) {
    console.error('getMyActivities error:', error);
    return res.status(500).json({ success: false, message: 'Could not load your activities' });
  }
};

/** @route POST /user/activities/:id/request-agent  (purchases: ask AsaMaria to assign a lawyer) */
export const requestAgentAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

    const updated = await Activity.findOneAndUpdate(
      { _id: id, user: getUserId(req), assignmentStatus: 'Not Requested' },
      { $set: { assignmentStatus: 'Pending' } },
      { new: true }
    );
    if (!updated) {
      return res.status(409).json({ success: false, message: 'Assignment already requested or activity not found' });
    }
    return res.status(200).json({ success: true, data: { activity: await loadClientActivity(updated._id) } });
  } catch (error) {
    console.error('requestAgentAssignment error:', error);
    return res.status(500).json({ success: false, message: 'Could not submit request' });
  }
};

/** @route POST /user/activities/:id/pay-legal-fee */
export const payLegalFee = async (req, res) => {
  const userId = getUserId(req);
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

  try {
    await verifyTransactionPin(User, userId, req.body?.pin);
  } catch (error) {
    return pinErrorResponse(res, error);
  }

  try {
    // Claim the payment first so a double-click can't charge twice
    const activity = await Activity.findOneAndUpdate(
      { _id: id, user: userId, legalFeeStatus: 'Unpaid', legalFee: { $gt: 0 } },
      { $set: { legalFeeStatus: 'Paid', legalFeePaidAt: new Date() } },
      { new: true }
    );
    if (!activity) {
      return res.status(409).json({ success: false, message: 'No legal fee is due on this activity' });
    }

    const fee = activity.legalFee;
    const user = await User.findOneAndUpdate(
      { _id: userId, $expr: { $gte: [{ $subtract: ['$walletBalance', { $ifNull: ['$pendingWithdrawal', 0] }] }, fee] } },
      {
        $inc: { walletBalance: -fee },
        $push: {
          transactions: {
            txRef: makeRef('TX'),
            title: `Legal fee: ${activity.title}`,
            category: 'Legal Fee',
            amount: fee,
            type: 'debit',
            status: 'Completed',
          },
        },
      },
      { new: true }
    ).select('walletBalance');

    if (!user) {
      await Activity.updateOne({ _id: id }, { $set: { legalFeeStatus: 'Unpaid' }, $unset: { legalFeePaidAt: 1 } });
      const current = await User.findById(userId).select('walletBalance');
      return res.status(400).json({
        success: false,
        code: 'INSUFFICIENT_FUNDS',
        message: 'Insufficient wallet balance. Please top up and try again.',
        data: { required: fee, walletBalance: current?.walletBalance || 0 },
      });
    }

    // Record AsaMaria's cut on the activity (the dashboard also derives it if this write ever fails)
    try {
      await Activity.updateOne({ _id: activity._id }, { $set: { legalPlatformFee: legalPlatformShare(activity) } });
    } catch (feeErr) {
      console.error('legalPlatformFee write failed for', activity.activityId, feeErr);
    }

    return res.status(200).json({
      success: true,
      message: 'Legal fee paid',
      data: { activity: await loadClientActivity(activity._id), walletBalance: user.walletBalance },
    });
  } catch (error) {
    console.error('payLegalFee error:', error);
    return res.status(500).json({ success: false, message: 'Server error while paying legal fee' });
  }
};

/**
 * @route PATCH /admin/activities/:id/assign
 * body (all optional, send what changes): { agentId, lawyer: { name, firm, phone, email }, legalFee }
 * Also used to lower legalFee after the user negotiates with the lawyer (only while unpaid).
 */
export const assignActivityTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { agentId, lawyer, legalFee } = req.body;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid ID' });

    const activity = await Activity.findById(id);
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });

    if (agentId) {
      if (!mongoose.isValidObjectId(agentId) || !(await Agent.exists({ _id: agentId }))) {
        return res.status(404).json({ success: false, message: 'Agent not found' });
      }
      activity.assignedAgent = agentId;
    }

    if (lawyer) {
      activity.lawyer = {
        name: lawyer.name ?? activity.lawyer?.name ?? '',
        firm: lawyer.firm ?? activity.lawyer?.firm ?? '',
        phone: lawyer.phone ?? activity.lawyer?.phone ?? '',
        email: lawyer.email ?? activity.lawyer?.email ?? '',
      };
    }

    if (legalFee !== undefined) {
      const fee = Number(legalFee);
      if (!Number.isFinite(fee) || fee < 0) {
        return res.status(400).json({ success: false, message: 'Invalid legal fee' });
      }
      if (activity.legalFeeStatus === 'Paid') {
        return res.status(409).json({ success: false, message: 'Legal fee is already paid and cannot be changed' });
      }
      activity.legalFee = fee;
    }

    if (activity.lawyer?.name) {
      activity.assignmentStatus = 'Assigned';
      if (activity.status === 'In Escrow') activity.status = 'Active';
    }
    if (activity.legalFeeStatus !== 'Paid') {
      activity.legalFeeStatus = activity.lawyer?.name && activity.legalFee > 0 ? 'Unpaid' : 'Awaiting Lawyer';
    }

    await activity.save();
    return res.status(200).json({ success: true, data: await loadClientActivity(activity._id) });
  } catch (error) {
    console.error('assignActivityTeam error:', error);
    return res.status(500).json({ success: false, message: 'Could not update assignment' });
  }
};