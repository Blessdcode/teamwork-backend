import { Router } from "express";
import {
    createArticle,
    deleteArticle,
    getAllArticle,
    getArticle,
    updateArticle,
} from "../controller/article.controllers.ts";
import { requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/", requireAuth, createArticle);
router.get("/:articleId", requireAuth, getArticle);
router.get("/", getAllArticle);
router.patch("/:articleId", requireAuth, updateArticle);
router.delete("/:articleId", requireAuth, deleteArticle);

export default router;
