import { Router } from "express";

import {
  create,
  getOne,
  mine,
  reschedule,
  update,
  updateStatus,
} from "../controllers/inspection.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

router.use(authenticate);

// House seekers and agents can both list "my" inspections — the controller
// returns the role-appropriate view. Declared before the agent-only guard.
router.get("/mine", authorize("AGENT", "LANDLORD", "USER"), mine);

router.use(authorize("AGENT", "LANDLORD"));

// Agent's inspections — must be declared before /:id.
router.post("/", create);
router.get("/:id", getOne);
router.patch("/:id", update);
router.patch("/:id/status", updateStatus);
router.post("/:id/reschedule", reschedule);

export default router;
