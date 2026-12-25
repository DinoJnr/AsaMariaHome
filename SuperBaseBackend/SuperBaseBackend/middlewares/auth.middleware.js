import jwt from "jsonwebtoken";
import User from "../models/auth/User.model.js";
import Agent from "../models/auth/Agent.model.js";
import { SuperBizAdmin } from "../models/auth/SuperBizAdmin.model.js";
import { LegalCounsel } from "../models/auth/LegalCounsel.model.js";
import { SuperBaseWorker } from "../models/superbaseadmin/SuperBaseWorker.model.js";
import * as WorkforceModule from "../models/auth/Workforce.model.js";
import { ConstructionPartner } from "../models/construction/ConstructionPartner.model.js";

const WorkforceModel =
  WorkforceModule.Workforce ||
  WorkforceModule.Worker ||
  WorkforceModule.WorkforceModel ||
  WorkforceModule.default;

const MODEL_BY_TYPE = {
  SUPER_BASE_WORKER: SuperBaseWorker,
  SUPER_BIZ_ADMIN: SuperBizAdmin,
  USER: User,
  AGENT: Agent,
  LEGAL: LegalCounsel,
  WORKFORCE: WorkforceModel,
  CONSTRUCTION: ConstructionPartner,
};

const BLOCKED_STATUSES = [
  "SUSPENDED",
  "FROZEN",
  "BANNED",
  "INACTIVE",
  "PENDING",
  "PENDING_VERIFICATION",
];

export const protect = async (req, res, next) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    return res
      .status(500)
      .json({ success: false, message: "Server authentication misconfiguration" });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ success: false, message: "Not authorized, no token provided" });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });

    if (decoded.id === "system_gate_master") {
      if (decoded.role !== "SUPER_ADMIN" || decoded.gateVerified !== true) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid system gate token" });
      }
      req.user = {
        _id: "system_gate_master",
        fullName: "Master System Gate",
        role: "SUPER_ADMIN",
        hasAllAccess: true,
        allowedPortals: ["home_admin", "financial_portal", "property_care"],
      };
      req.accountType = "SYSTEM_GATE";
      return next();
    }

    const Model = decoded.accountType && MODEL_BY_TYPE[decoded.accountType];
    if (!Model) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_INVALID",
        message: "Token is missing a valid accountType. Please sign in again.",
      });
    }

    const account = await Model.findById(decoded.id).select("-password");
    if (!account) {
      return res
        .status(401)
        .json({ success: false, message: "Account not found" });
    }

    // Revoke tokens issued before a password reset or manual logout-all
    const currentVersion = account.tokenVersion ?? 0;
    if ((decoded.tokenVersion ?? 0) !== currentVersion) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_REVOKED",
        message: "Session has been revoked. Please sign in again.",
      });
    }

    const currentStatus = (account.status || account.accountStatus || "ACTIVE").toUpperCase();
    if (BLOCKED_STATUSES.includes(currentStatus)) {
      return res.status(403).json({
        success: false,
        message: `Account is ${currentStatus.toLowerCase().replace(/_/g, " ")}. Access denied.`,
      });
    }

    const activeRole = account.role || decoded.role || "STAFF";
    req.user = account;
    req.user.role = activeRole.toUpperCase();
    req.accountType = decoded.accountType;
    req.portalId = decoded.portalId || null;

    return next();
  } catch (error) {
    const isExpired = error?.name === "TokenExpiredError";
    return res.status(401).json({
      success: false,
      code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
      message: isExpired
        ? "Session expired. Please sign in again."
        : "Not authorized, token failed",
    });
  }
};

export const authorize = (...allowedRoles) => {
  const normalizedAllowedRoles = allowedRoles.map((role) => role.toUpperCase());

  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        success: false,
        message: "Role authorization failed: missing user role.",
      });
    }

    const userRole = req.user.role.toUpperCase();
    if (!normalizedAllowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not permitted to perform this action.`,
      });
    }

    return next();
  };
};

// Enforces portal-level access for SuperBaseWorker staff (SUPER_ADMIN always passes)
export const requirePortal = (portalId) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }
  const role = (req.user.role || "").toUpperCase();
  if (role === "SUPER_ADMIN" || req.user.hasAllAccess === true) {
    return next();
  }
  const portals = Array.isArray(req.user.allowedPortals) ? req.user.allowedPortals : [];
  if (portals.includes(portalId)) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: `Access denied. Required portal permission: '${portalId}'.`,
  });
};

export const requireAuth = protect;
export const requireRole = (...roles) => authorize(...roles);
export const adminOnly = authorize("ADMIN", "SUPER_ADMIN", "SUB_ADMIN");