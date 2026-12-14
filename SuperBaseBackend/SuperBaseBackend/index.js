import express from "express";
import cors from "cors";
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
import superBaseroutes from './routes/superbaseadmin/superBase.routes.js'
import buildConsultingRoutes from './routes/build/buildConsulting.routes.js';
import financeRoutes from './routes/finance/finance.routes.js';
import { errorHandler } from './utils/error.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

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

// ...
app.use('/finance', financeRoutes);
app.use("/userauth", userAuthRouter);
app.use("/agentauth", agentAuthRouter);
app.use("/agent/properties", agentPropertyRoutes);
app.use("/user/properties", propertyRoutes);
app.use("/users", userProfileRoutes);
app.use("/wallet", userWalletRouter);
app.use("/agents", agentProfileRoutes);
app.use("/agentw", agentWalletRoutues);
app.use("/legal", legalAuthRouter);
app.use("/workforce", workforceRouter);
app.use("/superbiz", superBizPortalRoutes);
app.use("/superbase/access", superBaseAccessRoutes);
app.use("/superbase/settings", systemSettingsRoutes);
app.use("/construction-partner", constructionPartnerRoutes);
app.use("/inspection", inspectionRoutes);
app.use("/userEscrow", userEscrowRouter);
app.use("/agentDashboard", agentDashboardRoutes);

app.use('/uploads', express.static('uploads'));
app.use('/legal-assign', legalAssignRoutes);

// FIXED: Mounted under /legal so router handles /directives endpoints
app.use('/legal', legalDirectiveRoutes);

app.use('/escrow', activityLegalRoutes);
app.use('/legalprofile', legalProfileRoutes);
app.use("/superbase", superBaseroutes )


// ...
app.use('/maintenance', maintenanceRoutes);
// ...
app.use('/build-consulting', buildConsultingRoutes);
// app.use('/escrow', )

app.use(errorHandler); // keep last

const PORT = process.env.PORT || 5500;

app.listen(PORT, () => {
  console.log(`App has started running on port: ${PORT}`);
});