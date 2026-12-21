import { Router } from "express";

import {
  addNegotiationEntry,
  create,
  getOne,
  mine,
  update,
  updateStatus,
} from "../controllers/deal.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

router.use(authenticate);
router.use(authorize("AGENT"));

// Agent's deals — must be declared before /:id.
router.get("/mine", mine);
router.post("/", create);
router.get("/:id", getOne);
router.patch("/:id", update);
router.patch("/:id/status", updateStatus);
router.post("/:id/negotiations", addNegotiationEntry);

export default router;
