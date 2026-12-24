// CLIENT side: Activity Ledger page (request a lawyer, see lawyer + fee, pay fee).
import crypto from 'crypto';
import mongoose from 'mongoose';
import Activity from '../../models/user/Activity.model.js';
import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
import User from '../../models/auth/User.model.js';
import { HttpError } from '../../utils/error.js';
import { legalPlatformShare } from '../../utils/legalFee.js';

const own = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid activity.');
  const a = await Activity.findOne({ _id: req.params.id, user: req.user._id });
  if (!a) throw new HttpError(404, 'Activity not found.');
  return a;
};

// GET /activities
export const getMyActivities = async (req, res) => {
  const items = await Activity.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json(items);
};

// POST /activities/:id/request-agent  -> { activity }
export const requestAgent = async (req, res) => {
  const a = await Activity.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, assignmentStatus: 'Not Requested' },
    { $set: { assignmentStatus: 'Pending', legalFeeStatus: 'Awaiting Lawyer', legalRequestedAt: new Date() } },
    { new: true }
  );
  if (!a) throw new HttpError(409, 'A lawyer has already been requested for this activity.');
  res.json({ message: 'Request sent.', activity: a });
};


export const payLegalFee = async (req, res) => {
  const existing = await own(req);
  if (existing.legalFeeStatus !== 'Unpaid' || !(existing.legalFee > 0)) {
    throw new HttpError(409, 'There is no unpaid legal fee on this activity.');
  }

  try {
    await verifyTransactionPin(User, req.user._id, req.body?.pin);
  } catch (error) {
    return pinErrorResponse(res, error);
  }

  const claimed = await Activity.findOneAndUpdate(
    { _id: existing._id, legalFeeStatus: 'Unpaid' },
    { $set: { legalFeeStatus: 'Paid', legalFeePaidAt: new Date() } },
    { new: true }
  );
  if (!claimed) throw new HttpError(409, 'This fee was already paid.');

  const fee = claimed.legalFee;
  const debited = await User.findOneAndUpdate(
    { _id: req.user._id, walletBalance: { $gte: fee } },
    {
      $inc: { walletBalance: -fee },
      $push: {
        transactions: {
          txRef: `LGL-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          title: `Legal fee — ${claimed.title}`,
          category: 'Legal Verification',
          amount: fee,
          type: 'debit',
          status: 'Completed',
        },
      },
    },
    { new: true }
  );

  if (!debited) {
    await Activity.updateOne({ _id: claimed._id }, { $set: { legalFeeStatus: 'Unpaid' }, $unset: { legalFeePaidAt: '' } });
    throw new HttpError(402, 'Your wallet balance is too low. You were not charged.', 'INSUFFICIENT_FUNDS');
  }
  // Record AsaMaria's cut on the activity (the dashboard also derives it if this write ever fails)
  try {
    claimed.legalPlatformFee = legalPlatformShare(claimed);
    await Activity.updateOne({ _id: claimed._id }, { $set: { legalPlatformFee: claimed.legalPlatformFee } });
  } catch (feeErr) {
    console.error('legalPlatformFee write failed for', claimed.activityId, feeErr);
  }

  res.json({ message: 'Legal fee paid.', activity: claimed });
};