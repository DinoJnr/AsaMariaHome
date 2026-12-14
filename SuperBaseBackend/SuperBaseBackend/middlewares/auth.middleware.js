// middlewares/auth.middleware.js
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

const BLOCKED_STATUSES = ["SUSPENDED", "FROZEN", "BANNED", "INACTIVE"];

export const protect = async (req, res, next) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res
      .status(500)
      .json({ success: false, message: "Server authentication misconfiguration" });
  }

  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, jwtSecret);

      // Handle System Gate Master Token (requires explicit gateVerified claim)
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
        };
        return next();
      }

      let account = null;

      // Fast path: if token specifies accountType, query only that collection
      if (decoded.accountType && MODEL_BY_TYPE[decoded.accountType]) {
        account = await MODEL_BY_TYPE[decoded.accountType]
          .findById(decoded.id)
          .select("-password");
      } else {
        // Fallback lookup across collections for legacy tokens
        account = await SuperBaseWorker.findById(decoded.id).select("-password");

        if (!account) {
          account = await SuperBizAdmin.findById(decoded.id).select("-password");
        }
        if (!account) {
          account = await User.findById(decoded.id).select("-password");
        }
        if (!account) {
          account = await Agent.findById(decoded.id).select("-password");
        }
        if (!account) {
          account = await LegalCounsel.findById(decoded.id).select("-password");
        }
        if (!account && WorkforceModel) {
          account = await WorkforceModel.findById(decoded.id).select("-password");
        }
        if (!account && ConstructionPartner) {
          account = await ConstructionPartner.findById(decoded.id).select("-password");
        }
      }

      if (!account) {
        return res
          .status(401)
          .json({ success: false, message: "Account not found" });
      }

      // Enforce account status immediately on every request
      const currentStatus = (account.status || account.accountStatus || "ACTIVE").toUpperCase();
      if (BLOCKED_STATUSES.includes(currentStatus)) {
        return res.status(403).json({
          success: false,
          message: `Account is ${currentStatus.toLowerCase()}. Access denied.`,
        });
      }

      const activeRole = account.role || decoded.role || "STAFF";
      req.user = account;
      req.user.role = activeRole.toUpperCase();

      return next();
    } catch (error) {
      return res
        .status(401)
        .json({ success: false, message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Not authorized, no token provided" });
  }
};

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        success: false,
        message: "Role authorization failed: missing user role.",
      });
    }

    const userRole = req.user.role.toUpperCase();
    const normalizedAllowedRoles = allowedRoles.map((role) =>
      role.toUpperCase()
    );

    const isAdministrative = [
      "ADMIN",
      "SUPER_ADMIN",
      "AGENCY_ADMIN",
      "SUB_ADMIN",
      "WORKFORCE",
      "STAFF",
    ].includes(userRole);

    const isAllowed =
      normalizedAllowedRoles.includes(userRole) ||
      (normalizedAllowedRoles.includes("ADMIN") && isAdministrative);

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not permitted to perform this action.`,
      });
    }

    next();
  };
};

export const requireAuth = protect;
export const requireRole = (...roles) => authorize(...roles);
export const adminOnly = authorize(
  "ADMIN",
  "SUPER_ADMIN",
  "AGENCY_ADMIN",
  "SUB_ADMIN",
  "WORKFORCE",
  "STAFF"
);