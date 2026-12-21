
import { Router } from "express";

import {
  getMyApplication,
  getMyApplications,
  submitApplication,
  withdrawApplication,
} from "../controllers/rental-application.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

// All rental application routes require an authenticated account.
router.use(authenticate);

// House seeker routes — ownership is enforced server-side via
// res.locals.authUser.id; no user-supplied IDs are trusted.
router.post(
  "/:propertyId",
  authorize("USER"),
  submitApplication
);

router.get(
  "/mine",
  authorize("USER"),
  getMyApplications
);

router.get(
  "/:applicationId",
  authorize("USER"),
  getMyApplication
);

router.patch(
  "/:applicationId/withdraw",
  authorize("USER"),
  withdrawApplication
);

export default router;
