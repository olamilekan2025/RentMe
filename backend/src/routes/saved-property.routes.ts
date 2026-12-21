
import { Router } from "express";

import {
  getSavedProperties,
  saveProperty,
  removeSavedProperty,
} from "../controllers/saved-property.controller";

import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

// All saved-property endpoints require an authenticated house seeker.
router.use(authenticate, authorize("USER"));

// GET /api/v1/saved-properties
router.get("/", getSavedProperties);

// POST /api/v1/saved-properties/:propertyId
router.post("/:propertyId", saveProperty);

// DELETE /api/v1/saved-properties/:propertyId
router.delete("/:propertyId", removeSavedProperty);

export default router;
