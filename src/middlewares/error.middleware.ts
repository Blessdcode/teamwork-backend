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
        return res
            .status(HTTPSTATUS.BAD_REQUEST)
            .json({ status: "error", error: "Request body is not valid JSON" });
    }

    if (err.type === "entity.too.large") {
        return res
            .status(HTTPSTATUS.REQUEST_ENTITY_TOO_LARGE)
            .json({ status: "error", error: "Request body is too large" });
    }

    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ status: "error", error: err.message });
    }

    if (err.name === "MulterError") {
        const tooLarge = err.code === "LIMIT_FILE_SIZE";
        return res
            .status(tooLarge ? HTTPSTATUS.REQUEST_ENTITY_TOO_LARGE : HTTPSTATUS.BAD_REQUEST)
            .json({ status: "error", error: tooLarge ? "File must be 5 MB or less" : err.message });
    }

    console.error(err);
    res.status(HTTPSTATUS.INTERNAL_SERVER_ERROR).json({
        status: "error",
        error: "Something went wrong",
    });
};
