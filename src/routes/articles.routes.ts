import { Router } from "express";
import { createArticle, getArticle } from "../controller/article.controllers.ts";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/", requireAuth, createArticle);
router.get("/:articleId", requireAuth, getArticle);

export default router;
