import { Router } from "express";

import { getLocations, getOverview } from "../controllers/public.controller";

const router = Router();

router.get("/overview", getOverview);
router.get("/locations", getLocations);

export default router;
