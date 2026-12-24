import { Router } from "express";
import { createArticle } from "../controller/article.controllers.ts";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/", requireAuth, createArticle);

export default router;
