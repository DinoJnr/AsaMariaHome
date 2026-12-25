import { writeAudit } from './audit.js';

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export const isAccountLocked = (account) =>
  Boolean(account.lockUntil && account.lockUntil > Date.now());

export const recordFailedLogin = async (Model, account) => {
  const updated = await Model.findOneAndUpdate(
    { _id: account._id },
    { $inc: { loginAttempts: 1 } },
    { new: true }
  );
  const attempts = updated?.loginAttempts || 1;
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    await Model.updateOne(
      { _id: account._id },
      { $set: { loginAttempts: 0, lockUntil: new Date(Date.now() + LOCK_DURATION_MS) } }
    );
    return { locked: true, remaining: 0 };
  }
  return { locked: false, remaining: MAX_LOGIN_ATTEMPTS - attempts };
};

export const clearLoginAttempts = async (Model, account) => {
  if (account.loginAttempts || account.lockUntil) {
    await Model.updateOne(
      { _id: account._id },
      { $set: { loginAttempts: 0, lockUntil: null } }
    );
  }
};

export const auditAuth = (req, { action, account, email, role, status, reason }) =>
  writeAudit(req, {
    action,
    actorId: account?._id || null,
    actorRole: role || account?.role || 'ANONYMOUS',
    email: email || account?.email || account?.companyEmail || null,
    status,
    metadata: reason ? { reason } : {},
  });