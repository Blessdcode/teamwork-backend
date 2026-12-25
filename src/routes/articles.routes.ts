import { Router } from "express";
import {
    commentArticle,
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
router.post("/:articleId/comment", requireAuth, commentArticle);

export default router;
