
import { Router } from "express";

import {
  getManagedPayments,
  getMyPayments,
  recordPayment,
} from "../controllers/payment.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

// All payment routes require an authenticated account.
router.use(authenticate);

// House seeker: read-only access to their own payment history.
router.get(
  "/mine",
  authorize("USER"),
  getMyPayments
);

// Property owners and admins record/view payments for their rentals.
router.get(
  "/managed",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  getManagedPayments
);

router.post(
  "/",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  recordPayment
);

export default router;
