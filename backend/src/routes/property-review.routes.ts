
import { Router } from "express";

import {
  createReview,
  deleteReview,
  getMyReviews,
  getPublicPropertyReviews,
  getReceivedReviews,
  getReview,
  moderateReview,
  respondToReview,
  updateReview,
} from "../controllers/property-review.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

// Public read-only endpoint — must be declared before the auth guard.
// Returns only PUBLISHED reviews; visitors cannot submit or modify.
router.get(
  "/property/:propertyId",
  getPublicPropertyReviews
);

// All other property review routes require an authenticated account.
router.use(authenticate);

// House seeker routes — authorship is enforced server-side.
router.get(
  "/mine",
  authorize("USER"),
  getMyReviews
);

router.post(
  "/",
  authorize("USER"),
  createReview
);

router.get(
  "/:id",
  authorize("USER", "LANDLORD", "AGENT", "SUPER_ADMIN"),
  getReview
);

router.patch(
  "/:id",
  authorize("USER"),
  updateReview
);

router.delete(
  "/:id",
  authorize("USER"),
  deleteReview
);

// Property owner / admin routes.
router.get(
  "/received/all",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  getReceivedReviews
);

router.patch(
  "/:id/response",
  authorize("LANDLORD", "AGENT", "SUPER_ADMIN"),
  respondToReview
);

router.patch(
  "/:id/moderate",
  authorize("SUPER_ADMIN"),
  moderateReview
);

export default router;
