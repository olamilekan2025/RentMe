import { Router } from "express";

import {
  getOne,
  mine,
  report,
  respond,
} from "../controllers/review.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

router.use(authenticate);
router.use(authorize("AGENT"));

// Agent's reviews — must be declared before /:id.
router.get("/mine", mine);
router.get("/:id", getOne);
router.post("/:id/response", respond);
router.post("/:id/report", report);

export default router;
