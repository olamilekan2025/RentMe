import { Router } from "express";

import { submitContactMessage } from "../controllers/contact.controller";

const router = Router();

// Public contact form — no authentication required.
router.post("/", submitContactMessage);

export default router;
