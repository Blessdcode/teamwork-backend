import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";

const MAX_ID = 2_147_483_647;

export const parseId = (value: unknown, name: string): number => {
    const id = Number(value);

    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) {
        throw createError(HTTPSTATUS.BAD_REQUEST, `Invalid ${name} id`);
    }

    return id;
};
