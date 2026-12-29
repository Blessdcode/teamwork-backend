import { Router } from "express";
import {
    commentArticle,
    createArticle,
    deleteArticle,
    getArticle,
    getArticlesByTag,
    updateArticle,
} from "../controller/article.controllers.ts";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.get("/", requireAuth, getArticlesByTag);
router.get("/:articleId", requireAuth, getArticle);
router.post("/", requireAuth, createArticle);
router.post("/:articleId/comment", requireAuth, commentArticle);
router.patch("/:articleId", requireAuth, updateArticle);
router.delete("/:articleId", requireAuth, deleteArticle);

export default router;
