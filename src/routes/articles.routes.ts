import { Router } from "express";
import {
    createArticle,
    deleteArticle,
    getArticle,
    updateArticle,
} from "../controller/article.controllers.ts";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/", requireAuth, createArticle);
router.get("/:articleId", requireAuth, getArticle);
router.patch("/:articleId", requireAuth, updateArticle);
router.delete("/:articleId", requireAuth, deleteArticle);

export default router;
