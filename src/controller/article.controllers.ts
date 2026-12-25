import type { RequestHandler } from "express";
import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";
import { pool } from "../db/pool.ts";
import { parseId } from "../utils/parse-id.ts";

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

export const getArticle: RequestHandler = async (req, res) => {
    const articleId = parseId(req.params.articleId, "article");

    const result = await pool.query(
        `
        SELECT id, title, article, created_on FROM articles WHERE id = $1
        `,
        [articleId]
    );
    const article = result.rows[0];

    if (!article) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Article not found");
    }

    const commentResult = await pool.query(
        `
        SELECT id, comment, author_id FROM comments WHERE article_id = $1 ORDER BY created_on
        `,
        [articleId]
    );

    const comments = commentResult.rows.map((row) => ({
        commentId: row.id,
        comment: row.comment,
        authorId: row.author_id,
    }));

    res.json({
        status: "success",
        data: {
            id: article.id,
            createdOn: article.created_on,
            title: article.title,
            article: article.article,
            comments,
        },
    });
};

export const updateArticle: RequestHandler = async (req, res) => {
    const articleId = parseId(req.params.articleId, "article");

    const found = await pool.query("SELECT title, article, author_id FROM articles WHERE id = $1", [
        articleId,
    ]);
    const existing = found.rows[0];

    if (!existing) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Article not found");
    }

    if (existing.author_id !== req.user!.userId) {
        throw createError(HTTPSTATUS.FORBIDDEN, "You can only edit your own articles");
    }

    const { title = existing.title, article = existing.article } = req.body ?? {};

    if (typeof title !== "string" || title.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title cannot be empty");
    }
    if (title.length > 500) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title must be 500 characters or less");
    }
    if (typeof article !== "string" || article.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "article cannot be empty");
    }

    const result = await pool.query(
        `
        UPDATE articles
        SET title = $1, article = $2
        WHERE id = $3
        RETURNING title, article
        `,
        [title, article, articleId]
    );
    const updated = result.rows[0];

    res.json({
        status: "success",
        data: {
            message: "Article successfully updated",
            title: updated.title,
            article: updated.article,
        },
    });
};

export const deleteArticle: RequestHandler = async (req, res) => {
    const articleId = parseId(req.params.articleId, "article");

    const foundArticle = await pool.query(
        "SELECT title, article, author_id FROM articles WHERE id = $1",
        [articleId]
    );

    const existing = foundArticle.rows[0];

    if (!existing) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Article not found");
    }

    if (existing.author_id !== req.user!.userId) {
        throw createError(HTTPSTATUS.FORBIDDEN, "You can only delete your articles");
    }

    await pool.query(
        `
        DELETE FROM articles WHERE id = $1
        `,
        [articleId]
    );

    res.json({
        status: "success",
        data: {
            message: "Article successfully deleted",
        },
    });
};

export const commentArticle: RequestHandler = async (req, res) => {
    const articleId = parseId(req.params.articleId, "article");

    const { comment } = req.body ?? {};

    if (typeof comment !== "string" || comment.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "comment is required");
    }

    const found = await pool.query("SELECT title, article, author_id FROM articles WHERE id = $1", [
        articleId,
    ]);
    const article = found.rows[0];

    if (!article) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Article not found");
    }

    const result = await pool.query(
        `INSERT INTO comments (comment, author_id, article_id)
        VALUES ($1,$2,$3)
        RETURNING id, comment, author_id, article_id, created_on
        `,
        [comment, req.user!.userId, articleId]
    );

    const newComment = result.rows[0];

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: {
            message: "Comment successfully created",
            createdOn: newComment.created_on,
            articleTitle: article.title,
            article: article.article,
            comment: newComment.comment,
        },
    });
};
