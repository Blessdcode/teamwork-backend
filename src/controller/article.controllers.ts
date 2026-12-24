import type { RequestHandler } from "express";
import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";
import { pool } from "../db/pool.ts";

export const createArticle: RequestHandler = async (req, res) => {
    const { title, article } = req.body ?? {};

    if (typeof title !== "string" || title.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title is required");
    }
    if (typeof article !== "string" || article.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "article is required");
    }
    if (title.length > 500) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title must be 500 characters or less");
    }

    const authorId = req.user!.userId;

    const result = await pool.query(
        `
        INSERT INTO articles (title, article, author_id)
        VALUES ($1,$2,$3)
        RETURNING id, title, article, created_on
        `,
        [title, article, authorId]
    );

    const newArticle = result.rows[0];

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: {
            message: "Article successfully posted",
            articleId: newArticle.id,
            createdOn: newArticle.created_on,
            title: newArticle.title,
            article: newArticle.article,
        },
    });
};
