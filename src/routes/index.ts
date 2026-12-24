import { Router } from "express";
import authRoutes from "./auth.routes.ts";
import healthRoutes from "./health.routes.ts";
import { ENV } from "../config/env.config.ts";

const router = Router();

router.use("/health", healthRoutes);
// auth routes
router.use("/auth", authRoutes);

export default router;
