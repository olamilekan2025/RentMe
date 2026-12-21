
import { Router } from "express";

import {
  createEnquiry,
  getMyEnquiries,
  getReceivedEnquiries,
  updateEnquiryStatus,
} from "../controllers/enquiry.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

// All enquiry routes require an authenticated account.
router.use(authenticate);

// House seeker routes.
router.post(
  "/:propertyId",
  authorize("USER"),
  createEnquiry
);

router.get(
  "/mine",
  authorize("USER"),
  getMyEnquiries
);

// Landlord and agent routes.
router.get(
  "/received",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  getReceivedEnquiries
);

router.patch(
  "/:enquiryId/status",
  authorize("LANDLORD", "AGENT"),
  updateEnquiryStatus
);

export default router;
