
import { Router } from "express";

import { createReport, myReports } from "../controllers/report.controller";
import { authenticate } from "../middleware/authenticate";
import { reportRateLimit } from "../middleware/rate-limit";

const router = Router();

router.use(authenticate);

router.post("/", reportRateLimit, createReport);
router.get("/me", myReports);

export default router;
