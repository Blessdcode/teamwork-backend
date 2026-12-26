import type { ErrorRequestHandler, RequestHandler } from "express";
import { HTTPSTATUS } from "../config/http.config.ts";

export const notFound: RequestHandler = (req, res) => {
    res.status(HTTPSTATUS.NOT_FOUND).json({
        status: "error",
        error: `Route not found: ${req.method} ${req.path}`,
    });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
    if (err.type === "entity.parse.failed") {
        res.status(HTTPSTATUS.BAD_REQUEST).json({
            status: "error",
            error: "Request body is not valid JSON",
        });
        return;
    }

    if (err.type === "entity.too.large") {
        res.status(HTTPSTATUS.REQUEST_ENTITY_TOO_LARGE).json({
            status: "error",
            error: "Request body is too large",
        });
        return;
    }

    if (err.status >= 400 && err.status < 500) {
        res.status(err.status).json({ status: "error", error: err.message });
        return;
    }

    if (err.name === "MulterError") {
        const tooLarge = err.code === "LIMIT_FILE_SIZE";
        res.status(tooLarge ? HTTPSTATUS.REQUEST_ENTITY_TOO_LARGE : HTTPSTATUS.BAD_REQUEST).json({
            status: "error",
            error: tooLarge ? "File must be 5 MB or less" : err.message,
        });
        return;
    }

    console.error(err);
    res.status(HTTPSTATUS.INTERNAL_SERVER_ERROR).json({
        status: "error",
        error: "Something went wrong",
    });
};
