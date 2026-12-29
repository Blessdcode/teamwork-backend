import type { RequestHandler } from "express";
import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";
import { deleteCloudinary, uploadCloudinary } from "../utils/cloudinary.ts";
import { pool } from "../db/pool.ts";
import { parseId } from "../utils/parse-id.ts";

export const createGif: RequestHandler = async (req, res) => {
    const { title } = req.body ?? {};

    if (typeof title !== "string" || title.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title is required");
    }

    if (!req.file) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "image is required");
    }
    if (title.length > 255) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title must be 255 characters or less");
    }

    const imageUrl = await uploadCloudinary(req.file.buffer);

    const result = await pool.query(
        `INSERT INTO gifs (title, image_url, author_id)
     VALUES ($1, $2, $3)
     RETURNING id, title, image_url, created_on`,
        [title, imageUrl, req.user!.userId]
    );

    const gif = result.rows[0];

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: {
            gifId: gif.id,
            message: "GIF image successfully posted",
            createdOn: gif.created_on,
            title: gif.title,
            imageUrl: gif.image_url,
        },
    });
};

export const getGif: RequestHandler = async (req, res) => {
    const gifId = parseId(req.params.gifId, "gif");

    const result = await pool.query(
        "SELECT id, title, image_url, created_on FROM gifs WHERE id = $1",
        [gifId]
    );
    const gif = result.rows[0];

    if (!gif) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Gif not found");
    }

    const commentsResult = await pool.query(
        "SELECT id, comment, author_id FROM comments WHERE gif_id = $1 ORDER BY created_on",
        [gifId]
    );

    const comments = commentsResult.rows.map((row) => ({
        commentId: row.id,
        comment: row.comment,
        authorId: row.author_id,
    }));

    res.json({
        status: "success",
        data: {
            id: gif.id,
            createdOn: gif.created_on,
            title: gif.title,
            url: gif.image_url,
            comments,
        },
    });
};

export const commentGif: RequestHandler = async (req, res) => {
    const gifId = parseId(req.params.gifId, "gif");

    const { comment } = req.body ?? {};

    if (typeof comment !== "string" || comment.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "comment is required");
    }

    const found = await pool.query("SELECT title FROM gifs WHERE id = $1", [gifId]);
    const gif = found.rows[0];

    if (!gif) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Gif not found");
    }

    const result = await pool.query(
        `INSERT INTO comments (comment, author_id, gif_id)
        VALUES ($1,$2,$3)
        RETURNING id, comment, author_id, gif_id, created_on
        `,
        [comment, req.user!.userId, gifId]
    );

    const newComment = result.rows[0];

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: {
            message: "comment successfully created",
            createdOn: newComment.created_on,
            gifTitle: gif.title,
            comment: newComment.comment,
        },
    });
};

export const deleteGif: RequestHandler = async (req, res) => {
    const gifId = parseId(req.params.gifId, "gif");

    const foundGif = await pool.query(
        "SELECT title, image_url, author_id FROM gifs WHERE id = $1",
        [gifId]
    );

    const existing = foundGif.rows[0];

    if (!existing) {
        throw createError(HTTPSTATUS.NOT_FOUND, "Gif not found");
    }

    if (existing.author_id !== req.user!.userId) {
        throw createError(HTTPSTATUS.FORBIDDEN, "You can only delete your gifs");
    }

    await pool.query(
        `
        DELETE FROM gifs WHERE id = $1
        `,
        [gifId]
    );

    deleteCloudinary(existing.image_url).catch(console.error);

    res.json({
        status: "success",
        data: {
            message: "gif post successfully deleted",
        },
    });
};
