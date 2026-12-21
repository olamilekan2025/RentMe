import { Router } from "express";

import {
  createTicket,
  getMyTicket,
  listMyTickets,
  replyToTicket,
} from "../controllers/support.controller";
import { authenticate } from "../middleware/authenticate";

const router = Router();

router.use(authenticate);

router.post("/tickets", createTicket);
router.get("/tickets", listMyTickets);
router.get("/tickets/:id", getMyTicket);
router.post("/tickets/:id/replies", replyToTicket);

export default router;
