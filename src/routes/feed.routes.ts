import { Router } from "express";
import { getFeed } from "../controller/feeds.controller.ts";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();
router.get("/", requireAuth, getFeed);

export default router;
