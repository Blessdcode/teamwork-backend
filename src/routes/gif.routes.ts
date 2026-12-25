import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.ts";
import { uploadGif } from "../middlewares/upload.middleware.ts";
import { commentGif, createGif, getGif } from "../controller/gif.controller.ts";

const router = Router();

router.post("/", requireAuth, uploadGif, createGif);
router.get("/:gifId", requireAuth, getGif);
router.post("/:gifId/comment", requireAuth, commentGif);

export default router;
