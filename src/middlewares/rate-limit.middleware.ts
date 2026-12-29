import createError from "http-errors";
import { MemoryStore, rateLimit } from "express-rate-limit";
import { HTTPSTATUS } from "../config/http.config.ts";

const stores: MemoryStore[] = [];

const createLimiter = (limit: number, skipSuccessfulRequests: boolean) => {
    const store = new MemoryStore();
    stores.push(store);

    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        skipSuccessfulRequests,
        store,
        standardHeaders: "draft-6",
        legacyHeaders: false,
        handler: (_req, _res, next) => {
            next(
                createError(
                    HTTPSTATUS.TOO_MANY_REQUESTS,
                    "Too many attempts, please try again later"
                )
            );
        },
    });
};

export const signinLimiter = createLimiter(10, true);
export const emailLimiter = createLimiter(5, false);

export const resetLimits = async () => {
    await Promise.all(stores.map((store) => store.resetAll()));
};
