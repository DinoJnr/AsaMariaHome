import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import dotenv from "dotenv";

import userAuthRouter from "./routes/auth/userAuth.routes.js";
import agentAuthRouter from "./routes/auth/agentAuth.routes.js";
import agentPropertyRoutes from "./routes/agent/agentProperty.routes.js";

import propertyRoutes from "./routes/user/property.routes.js";
import userProfileRoutes from "./routes/user/userProfileRoutes.js";
import userWalletRouter from "./routes/user/walletRoutes.js";
import agentProfileRoutes from "./routes/agent/agentProfileRoutes.js";
import agentWalletRoutues from "./routes/agent/agentWallet.routes.js";
import legalAuthRouter from "./routes/auth/legalCounsel.routes.js";
import workforceRouter from "./routes/auth/workforce.routes.js";
import superBizPortalRoutes from "./routes/auth/superbizAuth.routes.js";
import superBaseAccessRoutes from "./routes/superbaseadmin/superBaseAccess.routes.js";
import systemSettingsRoutes from "./routes/settings/systemSettings.routes.js";
import constructionPartnerRoutes from "./routes/construction/constructionPartner.routes.js";
import inspectionRoutes from "./routes/inspections/inspectionRoutes.js";
import userEscrowRouter from "./routes/user/escrow.routes.js";
import agentDashboardRoutes from "./routes/agent/agentDashboard.routes.js";
import maintenanceRoutes from "./routes/maintenance/maintenance.routes.js";
import legalAssignRoutes from "./routes/legalroutes/legalAssign.routes.js";
import legalDirectiveRoutes from "./routes/legalroutes/legalDirective.routes.js";
import activityLegalRoutes from "./routes/legalroutes/activityLegal.routes.js";
import legalProfileRoutes from "./routes/legalroutes/legalProfile.routes.js";
import superBaseroutes from "./routes/superbaseadmin/superBase.routes.js";
import buildConsultingRoutes from "./routes/build/buildConsulting.routes.js";
import financeRoutes from "./routes/finance/finance.routes.js";
import maintenanceProfileRoutes from "./routes/maintenance/maintenanceProfile.routes.js";
import forgotPasswordRoutes from "./routes/forgotPassword/forgotPassword.routes.js";
import { protect } from "./middlewares/auth.middleware.js";
import { errorHandler } from "./utils/error.js";

dotenv.config();

if (!process.env.JWT_SECRET || !process.env.MASTER_PASSCODE) {
  console.error("FATAL: JWT_SECRET or MASTER_PASSCODE environment variable is missing.");
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.warn("WARNING: JWT_SECRET should be at least 32 random characters for production.");
}

// Keep sanitizeFilter off so internal $in queries do not trigger CastError.
// Ensure all auth/query inputs are explicitly coerced to strings.
mongoose.set("sanitizeFilter", false);

const app = express();

// Trust first proxy so req.ip and rate limiting use the real client IP
app.set("trust proxy", 1);

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS Whitelist
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://localhost:5176",
      "http://localhost:5177",
      "http://localhost:5178",
      "http://localhost:5179",
      "http://localhost:3000",
    ];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Default safe body limits (raise only on specific routes that actually need larger payloads)
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(express.json({ limit: "100kb" }));

// Dedicated Rate Limiter factory (separate bucket per route group)
const createLimiter = (max, windowMs = 15 * 60 * 1000) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, please try again later." },
  });

const userAuthLimiter = createLimiter(30);
const agentAuthLimiter = createLimiter(30);
const superBizLimiter = createLimiter(30);
const superBaseAccessLimiter = createLimiter(30);
const forgotPasswordLimiter = createLimiter(15);

const walletLimiter = createLimiter(120);
const legalLimiter = createLimiter(120);
const workforceLimiter = createLimiter(120);
const constructionLimiter = createLimiter(120);

// Health Check
app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    db: dbReady ? "connected" : "disconnected",
    uptime: process.uptime(),
  });
});

// Routes
app.use("/finance", financeRoutes);
app.use("/userauth", userAuthLimiter, userAuthRouter);
app.use("/agentauth", agentAuthLimiter, agentAuthRouter);
app.use("/agent/properties", agentPropertyRoutes);
app.use("/user/properties", propertyRoutes);
app.use("/users", userProfileRoutes);
app.use("/wallet", walletLimiter, userWalletRouter);
app.use("/agents", agentProfileRoutes);
app.use("/agentw", agentWalletRoutues);
app.use("/legal", legalLimiter, legalAuthRouter);
app.use("/legal", legalDirectiveRoutes);
app.use("/workforce", workforceLimiter, workforceRouter);
app.use("/superbiz", superBizLimiter, superBizPortalRoutes);
app.use("/superbase/access", superBaseAccessLimiter, superBaseAccessRoutes);
app.use("/superbase/settings", systemSettingsRoutes);
app.use("/construction-partner", constructionLimiter, constructionPartnerRoutes);
app.use("/inspection", inspectionRoutes);
app.use("/userEscrow", userEscrowRouter);
app.use("/agentDashboard", agentDashboardRoutes);

// Protect legacy local uploads behind authentication
app.use("/uploads", protect, express.static("uploads"));
app.use("/legal-assign", legalAssignRoutes);
app.use("/escrow", activityLegalRoutes);
app.use("/legalprofile", legalProfileRoutes);
app.use("/superbase", superBaseroutes);
app.use("/maintenance", maintenanceRoutes);
app.use("/build-consulting", buildConsultingRoutes);
app.use("/maintenance-profile", maintenanceProfileRoutes);
app.use("/forgot-password", forgotPasswordLimiter, forgotPasswordRoutes);

app.use(errorHandler); // keep last

const URI = process.env.MONGO_URI;
const PORT = process.env.PORT || 5500;
let server;

mongoose
  .connect(URI, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 5000,
  })
  .then(async () => {
    console.log("Mongoose has been successfully connected");
    try {
      await mongoose.connection
        .collection("users")
        .dropIndex("transactions.txRef_1");
      console.log("Successfully dropped stale transactions.txRef_1 unique index");
    } catch (err) {
      // Safe to ignore if index has already been dropped
    }

    server = app.listen(PORT, () => {
      console.log(`App has started running on port: ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB not connecting:", err.message);
    process.exit(1);
  });

// Graceful shutdown
const shutdown = (signal) => {
  console.log(`${signal} received. Closing HTTP server and MongoDB connection...`);
  if (server) {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));