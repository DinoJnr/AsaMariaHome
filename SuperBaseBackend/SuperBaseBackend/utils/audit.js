import crypto from "crypto";
import { AuditLog } from "../models/audit/AuditLog.model.js";

const SECRET_KEYS = /pass|otp|pin|token|secret|authorization|cookie|accountnumber/i;

const redact = (value) => {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, SECRET_KEYS.test(k) ? "[REDACTED]" : redact(v)])
  );
};

export async function writeAudit(req, event) {
  try {
    const hmacKey = process.env.AUDIT_HMAC_KEY;
    if (!hmacKey) {
      console.error("AUDIT_HMAC_KEY missing; skipping audit write for", event.action);
      return;
    }

    const record = JSON.parse(
      JSON.stringify({
        actorId: String(event.actorId || req.user?._id || "") || null,
        actorRole: event.actorRole || req.user?.role || "ANONYMOUS",
        email: (event.email || req.user?.email || req.user?.companyEmail || "").toLowerCase() || null,
        action: event.action,
        targetId: event.targetId ? String(event.targetId) : null,
        ipAddress: req.ip || "",
        userAgent: String(req.get?.("user-agent") || "").slice(0, 300),
        status: event.status,
        metadata: redact(event.metadata || {}),
        timestamp: new Date(),
      })
    );

    const signature = crypto
      .createHmac("sha256", hmacKey)
      .update(JSON.stringify(record))
      .digest("hex");

    await AuditLog.create({ ...record, signature });
  } catch (error) {
    console.error("AUDIT WRITE FAILED:", event.action, error.message);
  }
}

export const audit = (action, describe = () => ({})) => (req, res, next) => {
  res.on("finish", () => {
    writeAudit(req, {
      action,
      status: res.statusCode < 400 ? "SUCCESS" : "FAILURE",
      metadata: { httpStatus: res.statusCode },
      ...describe(req, res),
    });
  });
  next();
};