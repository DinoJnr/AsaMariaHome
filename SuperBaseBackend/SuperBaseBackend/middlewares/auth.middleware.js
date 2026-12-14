// middlewares/auth.middleware.js
import jwt from "jsonwebtoken";
import User from "../models/auth/User.model.js";
import Agent from "../models/auth/Agent.model.js";
import { SuperBizAdmin } from "../models/auth/SuperBizAdmin.model.js";
import { LegalCounsel } from "../models/auth/LegalCounsel.model.js";
import { SuperBaseWorker } from "../models/superbaseadmin/SuperBaseWorker.model.js";
import * as WorkforceModule from "../models/auth/Workforce.model.js";
import { ConstructionPartner } from '../models/construction/ConstructionPartner.model.js';
// import { SuperBizAdmin } from "../models/auth/SuperBizAdmin.model.js";

const WorkforceModel =
  WorkforceModule.Workforce ||
  WorkforceModule.Worker ||
  WorkforceModule.WorkforceModel ||
  WorkforceModule.default;

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "fallback_secret"
      );

      // Handle System Gate Master Token
      if (decoded.id === 'system_gate_master') {
        req.user = {
          _id: 'system_gate_master',
          fullName: 'Master System Gate',
          role: 'SUPER_ADMIN',
        };
        return next();
      }

      // 1. Check SuperBaseWorker model (for provisioned staff)
      let account = await SuperBaseWorker.findById(decoded.id).select("-password");

      // 2. Check SuperBizAdmin model
      if (!account) {
        account = await SuperBizAdmin.findById(decoded.id).select("-password");
      }

      // 3. Check User model
      if (!account) {
        account = await User.findById(decoded.id).select("-password");
      }

      // 4. Check Agent model
      if (!account) {
        account = await Agent.findById(decoded.id).select("-password");
      }

      // 5. Check LegalCounsel model
      if (!account) {
        account = await LegalCounsel.findById(decoded.id).select("-password");
      }

      // 6. Check Workforce model
      if (!account && WorkforceModel) {
        account = await WorkforceModel.findById(decoded.id).select("-password");
      }

      if (!account) {
        return res
          .status(401)
          .json({ success: false, message: "Account not found" });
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
      role.toUpperCase(),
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
  "STAFF",
);
