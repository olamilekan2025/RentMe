import { Router } from "express";

import {
  getAgent,
  listAgents,
} from "../controllers/agent-public.controller";

const router = Router();

// Public agent directory — no authentication required.
router.get("/", listAgents);
router.get("/:slug", getAgent);

export default router;
