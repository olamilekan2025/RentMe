
import { Router } from "express";

import {
  getProperties,
  getPropertyBySlug,
} from "../controllers/property.controller";
import {
  create,
  mine,
  updateAvailability,
  uploadImage,
} from "../controllers/property-create.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize as authorizeRole } from "../middleware/authorize";
import { handlePropertyImageUpload } from "../middleware/upload";

const router = Router();

// Authenticated landlord/agent endpoints — must be declared before /:slug.
router.post(
  "/images",
  authenticate,
  authorizeRole("LANDLORD", "AGENT"),
  handlePropertyImageUpload,
  uploadImage
);
router.post(
  "/",
  authenticate,
  authorizeRole("LANDLORD", "AGENT"),
  create
);
router.get(
  "/mine",
  authenticate,
  authorizeRole("LANDLORD", "AGENT"),
  mine
);
router.patch(
  "/:id/availability",
  authenticate,
  authorizeRole("LANDLORD", "AGENT"),
  updateAvailability
);

// Public listings.
router.get("/", getProperties);
router.get("/:slug", getPropertyBySlug);

export default router;
