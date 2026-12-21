import { Router } from "express";

import {
  addInteraction,
  create,
  getOne,
  mine,
  update,
} from "../controllers/client.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const router = Router();

router.use(authenticate);
router.use(authorize("AGENT"));

// Agent's private client list — must be declared before /:id.
router.get("/mine", mine);
router.post("/", create);
router.get("/:id", getOne);
router.patch("/:id", update);
router.post("/:id/interactions", addInteraction);

export default router;
