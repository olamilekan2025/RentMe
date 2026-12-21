import { Router } from "express";

import {
  getOne,
  mine,
} from "../controllers/commission.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

router.use(authenticate);
router.use(authorize("AGENT"));

// Agent's commissions — read-only. All mutations are SUPER_ADMIN only.
router.get("/mine", mine);
router.get("/mine/:id", getOne);

export default router;
