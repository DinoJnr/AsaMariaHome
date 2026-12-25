import jwt from "jsonwebtoken";
import { ConstructionPartner } from "../models/construction/ConstructionPartner.model.js";

const BLOCKED_STATUSES = ["SUSPENDED", "PENDING_VERIFICATION"];

export const protectConstructionPartner = async (req, res, next) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    return res
      .status(500)
      .json({ success: false, message: "Server authentication misconfiguration" });
  }

  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No partner authorization token provided.",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });

    if (!decoded.id) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_INVALID",
        message: "Invalid partner token payload.",
      });
    }

    const partner = await ConstructionPartner.findById(decoded.id).select("-password");
    if (!partner) {
      return res.status(401).json({
        success: false,
        message: "Construction partner account not found.",
      });
    }

    if ((decoded.tokenVersion ?? 0) !== (partner.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_REVOKED",
        message: "Partner session revoked. Please sign in again.",
      });
    }

    const currentStatus = (partner.status || "ACTIVE").toUpperCase();
    if (BLOCKED_STATUSES.includes(currentStatus)) {
      return res.status(403).json({
        success: false,
        message: `Partner firm account is ${currentStatus.toLowerCase().replace(/_/g, " ")}.`,
      });
    }

    req.user = partner;
    req.partner = partner;
    req.accountType = "CONSTRUCTION";
    return next();
  } catch (error) {
    const isExpired = error?.name === "TokenExpiredError";
    return res.status(401).json({
      success: false,
      code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
      message: isExpired
        ? "Partner session expired. Please sign in again."
        : "Invalid or expired partner token.",
    });
  }
};