import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.ts";
import { uploadGif } from "../middlewares/upload.middleware.ts";
import { commentGif, createGif, deleteGif, getGif } from "../controller/gif.controller.ts";

const router = Router();

router.get("/:gifId", requireAuth, getGif);
router.post("/", requireAuth, uploadGif, createGif);
router.post("/:gifId/comment", requireAuth, commentGif);
router.delete("/:gifId", requireAuth, deleteGif);

export default router;
