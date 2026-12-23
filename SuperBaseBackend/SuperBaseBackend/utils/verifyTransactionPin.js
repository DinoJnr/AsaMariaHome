// utils/verifyTransactionPin.js
//
// 1) Add to the User model AND the Agent model (and later Workforce / ConstructionPartner):
//      pinAttempts:    { type: Number, default: 0 },
//      pinLockedUntil: { type: Date, default: null },
//
// 2) Call it at the TOP of any controller that moves money or changes payout details,
//    before anything is changed:
//
//      import { verifyTransactionPin, pinErrorResponse } from '../../utils/verifyTransactionPin.js';
//
//      export const addBankAccount = async (req, res) => {
//        try {
//          await verifyTransactionPin(User, req.user._id, req.body.pin);
//          // ...existing code...
//        } catch (error) {
//          return pinErrorResponse(res, error);
//        }
//      };
//
// NOTE: a wrong PIN returns 400 (not 401) on purpose. Your axios interceptor logs the user out on 401.

import bcrypt from 'bcryptjs';

const MAX_TRIES = 5;
const LOCK_MS = 30 * 60 * 1000;

const fail = (status, message) => Object.assign(new Error(message), { status, isPinError: true });

export const verifyTransactionPin = async (Model, accountId, pin) => {
  const acct = await Model.findById(accountId);
  if (!acct) throw fail(404, 'Account not found.');
  if (!acct.transactionPin) throw fail(400, 'Set a transaction PIN first.');

  if (acct.pinLockedUntil && acct.pinLockedUntil > Date.now()) {
    throw fail(423, 'PIN locked after too many attempts. Try again later.');
  }

  const valid =
    /^\d{4}$/.test(String(pin ?? '')) && (await bcrypt.compare(String(pin), acct.transactionPin));

  if (!valid) {
    const tries = (acct.pinAttempts || 0) + 1;
    const lock = tries >= MAX_TRIES;
    await Model.updateOne(
      { _id: acct._id },
      lock
        ? { $set: { pinAttempts: 0, pinLockedUntil: new Date(Date.now() + LOCK_MS) } }
        : { $inc: { pinAttempts: 1 } }
    );
    throw fail(
      lock ? 423 : 400,
      lock ? 'Too many wrong attempts. PIN locked for 30 minutes.' : `Incorrect PIN. ${MAX_TRIES - tries} attempt(s) left.`
    );
  }

  if (acct.pinAttempts || acct.pinLockedUntil) {
    await Model.updateOne({ _id: acct._id }, { $set: { pinAttempts: 0, pinLockedUntil: null } });
  }
  return acct;
};

// Use in catch blocks: PIN errors keep their status, everything else stays a 500
export const pinErrorResponse = (res, error) =>
  res
    .status(error.isPinError ? error.status : 500)
    .json({ success: false, message: error.message });