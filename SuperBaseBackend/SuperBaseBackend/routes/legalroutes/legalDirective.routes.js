// routes/legalroutes/legalDirective.routes.js
import express from "express";
import multer from "multer";
import { protect } from "../../middlewares/auth.middleware.js";
import { wrap } from "../../utils/error.js";
import {
  listDirectives,
  acceptDirective,
  rejectDirective,
  adjustDirectiveFee,
  uploadDocument,
  saveTitleFindings,
  completeDirective,
  deleteDocument,
} from "../../controller/legalcontroller/legalDirective.controller.js";
import { getLegalDashboardOverview } from '../../controller/legalcontroller/legalDashboard.controller.js';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
});

const legalOnly = (req, res, next) =>
  req.user?.role === "LEGAL"
    ? next()
    : res.status(403).json({ message: "Legal counsel access only." });

const router = express.Router();

// Re-enable authentication protection middleware
router.use(protect);

router.get("/directives", wrap(listDirectives));
router.patch("/directives/:id/accept", wrap(acceptDirective));
router.patch("/directives/:id/reject", wrap(rejectDirective));
router.patch("/directives/:id/fee", wrap(adjustDirectiveFee));
router.post(
  "/directives/:id/documents",
  upload.single("file"),
  wrap(uploadDocument),
);
router.patch("/directives/:id/findings", wrap(saveTitleFindings));
router.post("/directives/:id/complete", wrap(completeDirective));
router.get("/dashboard/overview", getLegalDashboardOverview);
router.delete("/directives/:id/documents/:docIndex", wrap(deleteDocument));
export default router;
