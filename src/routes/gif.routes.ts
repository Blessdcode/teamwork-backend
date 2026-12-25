import { Router } from "express";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.ts";
import { uploadGif } from "../middlewares/upload.middleware.ts";
import { createGif } from "../controller/gif.controller.ts";

const router = Router();

router.post("/", requireAuth, uploadGif, createGif);

export default router;
