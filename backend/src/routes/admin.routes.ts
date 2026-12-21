
import { Router } from "express";

import {
  approve,
  getApplications,
  getHistory,
  markUnderReview,
  reactivate,
  reject,
  requestInformation,
  saveReviewNotes,
  suspend,
} from "../controllers/admin-application.controller";
import {
  getApplicationDetailHandler,
  getVerificationQueueHandler,
  updateDocumentStatusHandler,
  updateIdentityStatus,
  updatePropertyStatus,
} from "../controllers/admin-verification.controller";
import { getDocumentAccessUrl } from "../controllers/verification-document.controller";
import {
  getReport,
  listReports,
  updateStatus,
} from "../controllers/admin-report.controller";
import {
  createCommission,
  getCommission,
  listCommissions,
  updateCommissionStatus,
} from "../controllers/admin-commission.controller";
import {
  listProperties,
  listUsers,
} from "../controllers/admin-directory.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

router.use(authenticate, authorize("SUPER_ADMIN"));

// Directory listings (read-only)
router.get("/users", listUsers);
router.get("/properties", listProperties);

// Application review
router.get("/applications", getApplications);
router.get("/applications/:id/history", getHistory);
router.post("/applications/:id/start-review", markUnderReview);
router.post("/applications/:id/approve", approve);
router.post("/applications/:id/reject", reject);
router.post("/applications/:id/request-information", requestInformation);
router.patch("/applications/:id/review-notes", saveReviewNotes);

// Account enforcement
router.post("/accounts/:id/suspend", suspend);
router.post("/accounts/:id/reactivate", reactivate);

// Verification centre
router.get("/verifications", getVerificationQueueHandler);
router.get("/verifications/applications/:userId", getApplicationDetailHandler);
router.patch("/verifications/identity/:id", updateIdentityStatus);
router.patch("/verifications/property/:id", updatePropertyStatus);
router.patch("/verifications/documents/:id", updateDocumentStatusHandler);

// Secure document access (short-lived signed URLs)
router.get("/documents/:id/access-url", getDocumentAccessUrl);

// Fraud reports
router.get("/reports", listReports);
router.get("/reports/:id", getReport);
router.patch("/reports/:id/status", updateStatus);

// Commission management (Super Admin only — agents are read-only)
router.get("/commissions", listCommissions);
router.post("/commissions", createCommission);
router.get("/commissions/:id", getCommission);
router.patch("/commissions/:id/status", updateCommissionStatus);

export default router;
