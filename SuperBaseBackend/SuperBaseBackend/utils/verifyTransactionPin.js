import bcrypt from "bcryptjs";

const MAX_TRIES = 5;
const LOCK_MS = 30 * 60 * 1000;

const fail = (status, message) =>
  Object.assign(new Error(message), { status, isPinError: true });

export const verifyTransactionPin = async (Model, accountId, pin) => {
  const acct = await Model.findById(accountId).select("+transactionPin +pinAttempts +pinLockedUntil");
  if (!acct) throw fail(404, "Account not found.");
  if (!acct.transactionPin) throw fail(400, "Set a transaction PIN first.");

  if (acct.pinLockedUntil && acct.pinLockedUntil > Date.now()) {
    throw fail(423, "PIN locked after too many attempts. Try again later.");
  }

  const valid =
    /^\d{4}$/.test(String(pin ?? "")) &&
    (await bcrypt.compare(String(pin), acct.transactionPin));

  if (!valid) {
    const updated = await Model.findOneAndUpdate(
      { _id: acct._id },
      { $inc: { pinAttempts: 1 } },
      { new: true }
    );
    const tries = updated?.pinAttempts || 1;
    if (tries >= MAX_TRIES) {
      await Model.updateOne(
        { _id: acct._id },
        { $set: { pinAttempts: 0, pinLockedUntil: new Date(Date.now() + LOCK_MS) } }
      );
      throw fail(423, "Too many wrong attempts. PIN locked for 30 minutes.");
    }
    throw fail(400, `Incorrect PIN. ${MAX_TRIES - tries} attempt(s) left.`);
  }

  if (acct.pinAttempts || acct.pinLockedUntil) {
    await Model.updateOne(
      { _id: acct._id },
      { $set: { pinAttempts: 0, pinLockedUntil: null } }
    );
  }
  return acct;
};

// Always returns 400/423/404 for PIN errors (never 401, so axios won't log the user out)
export const pinErrorResponse = (res, error) =>
  res
    .status(error.isPinError ? error.status : 500)
    .json({ success: false, message: error.isPinError ? error.message : "PIN verification failed." });