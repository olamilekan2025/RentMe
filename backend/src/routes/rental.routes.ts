
import { Router } from "express";

import {
  createRental,
  getManagedRentals,
  getMyRentals,
  terminateRental,
} from "../controllers/rental.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

// All rental routes require an authenticated account.
router.use(authenticate);

// House seeker: read-only access to their own tenancy records.
router.get(
  "/mine",
  authorize("USER"),
  getMyRentals
);

// Property owners and admins manage tenancy records.
router.get(
  "/managed",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  getManagedRentals
);

router.post(
  "/",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  createRental
);

router.patch(
  "/:rentalId/terminate",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  terminateRental
);

export default router;
