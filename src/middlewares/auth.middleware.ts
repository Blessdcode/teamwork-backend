import type { RequestHandler } from "express";
import createError from "http-errors";
import { verifyToken } from "../utils/token.ts";
import { HTTPSTATUS } from "../config/http.config.ts";

export const requireAuth: RequestHandler = (req, _res, next) => {
    const [scheme, token] = req.headers.authorization?.split(" ") ?? [];

    if (scheme !== "Bearer" || !token) {
        throw createError(HTTPSTATUS.UNAUTHORIZED, "Please sign in");
    }

    try {
        req.user = verifyToken(token);
    } catch {
        throw createError(HTTPSTATUS.UNAUTHORIZED, "Invalid token or expired");
    }

    next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
    if (!req.user?.isAdmin) {
        throw createError(
            HTTPSTATUS.FORBIDDEN,
            "You do not have permission to perform this action"
        );
    }
    next();
};
