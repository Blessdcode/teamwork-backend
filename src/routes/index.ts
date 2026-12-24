import { Router } from "express";
import authRoutes from "./auth.routes.ts";
import healthRoutes from "./health.routes.ts";
import articleRoutes from "./articles.routes.ts";

const router = Router();

router.use("/health", healthRoutes);
// auth routes
router.use("/auth", authRoutes);

router.use("/articles", articleRoutes);

export default router;
