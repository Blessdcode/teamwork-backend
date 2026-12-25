import type { RequestHandler } from "express";
import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";

export const createGif: RequestHandler = async (req, res) => {
    const { title } = req.body ?? {};

    if (typeof title !== "string" || title.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "title is required");
    }

    if (!req.file) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "image is required");
    }

    res.json({ status: "success", data: { title, file: req.file.originalname } });
};
