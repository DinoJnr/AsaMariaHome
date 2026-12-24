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
import maintenanceRoutes from './routes/maintenance/maintenance.routes.js';
import legalAssignRoutes from './routes/legalroutes/legalAssign.routes.js';
import legalDirectiveRoutes from './routes/legalroutes/legalDirective.routes.js';
import activityLegalRoutes from './routes/legalroutes/activityLegal.routes.js';
import legalProfileRoutes from './routes/legalroutes/legalProfile.routes.js';
import superBaseroutes from './routes/superbaseadmin/superBase.routes.js';
import buildConsultingRoutes from './routes/build/buildConsulting.routes.js';
import financeRoutes from './routes/finance/finance.routes.js';
import maintenanceProfileRoutes from './routes/maintenance/maintenanceProfile.routes.js';
import forgotPasswordRoutes from "./routes/forgotPassword/forgotPassword.routes.js";
import { protect } from './middlewares/auth.middleware.js';
import { errorHandler } from './utils/error.js';

dotenv.config();
dotenv.config();

if (!process.env.JWT_SECRET || !process.env.MASTER_PASSCODE) {
  console.error("FATAL: JWT_SECRET or MASTER_PASSCODE environment variable is missing.");
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET environment variable is missing.");
  process.exit(1);
}

const app = express();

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

app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.json({ limit: "10mb" }));

// Rate Limiters
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." },
});

const URI = process.env.MONGO_URI;

mongoose
  .connect(URI)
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
  })
  .catch((err) => {
    console.log("MongoDB not connecting");
    console.log(err);
  });

// Routes
app.use('/finance', financeRoutes);
app.use("/userauth", authRateLimiter, userAuthRouter);
app.use("/agentauth", authRateLimiter, agentAuthRouter);
app.use("/agent/properties", agentPropertyRoutes);
app.use("/user/properties", propertyRoutes);
app.use("/users", userProfileRoutes);
app.use("/wallet", userWalletRouter);
app.use("/agents", agentProfileRoutes);
app.use("/agentw", agentWalletRoutues);
app.use("/legal", legalAuthRouter);
app.use("/legal", legalDirectiveRoutes);
app.use("/workforce", authRateLimiter, workforceRouter);
app.use("/superbiz", authRateLimiter, superBizPortalRoutes);
app.use("/superbase/access", superBaseAccessRoutes);
app.use("/superbase/settings", systemSettingsRoutes);
app.use("/construction-partner", constructionPartnerRoutes);
app.use("/inspection", inspectionRoutes);
app.use("/userEscrow", userEscrowRouter);
app.use("/agentDashboard", agentDashboardRoutes);

// Protect legacy local uploads behind authentication
app.use('/uploads', protect, express.static('uploads'));
app.use('/legal-assign', legalAssignRoutes);
app.use('/escrow', activityLegalRoutes);
app.use('/legalprofile', legalProfileRoutes);
app.use("/superbase", superBaseroutes);
app.use('/maintenance', maintenanceRoutes);
app.use('/build-consulting', buildConsultingRoutes);
app.use('/maintenance-profile', maintenanceProfileRoutes);
app.use("/forgot-password", authRateLimiter, forgotPasswordRoutes);


// inside // Routes

app.use(errorHandler); // keep last

const PORT = process.env.PORT || 5500;

app.listen(PORT, () => {
  console.log(`App has started running on port: ${PORT}`);
});