import express from "express";
import { 
  requestInspection, 
  getAgentInspections, 
  updateInspectionStatus, 
  replyToInspection 
} from "../../controller/Inspecttions/propertyInspectionController.js";
import { protect } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/inspections/request", protect, requestInspection);
router.get("/agent/inspections", protect, getAgentInspections);
router.patch("/agent/inspections/:inspectionId/status", protect, updateInspectionStatus);
router.post("/agent/inspections/:inspectionId/reply", protect, replyToInspection);

export default router;

