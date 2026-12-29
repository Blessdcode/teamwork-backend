import { Router } from "express";
import authRoutes from "./auth.routes.ts";
import healthRoutes from "./health.routes.ts";
import articleRoutes from "./articles.routes.ts";
import feedsRoutes from "./feed.routes.ts";
import gifsRoutes from "./gif.routes.ts";
import flagRoutes from "./flag.routes.ts";

const router = Router();

router.use("/health", healthRoutes);

router.use("/auth", authRoutes);

router.use("/articles", articleRoutes);

router.use("/feed", feedsRoutes);

router.use("/gifs", gifsRoutes);

router.use("/flags", flagRoutes);

export default router;
