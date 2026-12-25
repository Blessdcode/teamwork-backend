import type { RequestHandler } from "express";
import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";
import { uploadCloudinary } from "../utils/cloudinary.ts";
import { pool } from "../db/pool.ts";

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
