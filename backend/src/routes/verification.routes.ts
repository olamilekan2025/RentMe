
import { Router } from "express";

import {
  deleteDocument,
  listDocuments,
  uploadDocument,
} from "../controllers/verification-document.controller";
import {
  getHistory,
  getStatus,
  submitIdentity,
  submitProperty,
  updateProfile,
} from "../controllers/verification.controller";
import { authenticateApplicant } from "../middleware/authenticate";
import { handleDocumentUpload } from "../middleware/upload";
import {
  verificationRateLimit,
  verificationUploadLimiter,
} from "../middleware/rate-limit";

const router = Router();

router.use(authenticateApplicant);

// Verification status & submissions
router.get("/status/me", getStatus);
router.get("/history/me", getHistory);
router.patch("/profile/me", verificationRateLimit, updateProfile);
router.post("/identity/submit", verificationRateLimit, submitIdentity);
router.post("/property/submit", verificationRateLimit, submitProperty);

// Private document management
router.post(
  "/documents",
  verificationUploadLimiter,
  handleDocumentUpload,
  uploadDocument
);
router.get("/documents/me", listDocuments);
router.delete("/documents/:id", deleteDocument);

export default router;
