import createError from "http-errors";
import multer from "multer";
import { HTTPSTATUS } from "../config/http.config.ts";

const MAX_SIZE = 5 * 1024 * 1024;

export const uploadGif = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype !== "image/gif") {
            cb(createError(HTTPSTATUS.BAD_REQUEST, "Only gif files are allowed"));
            return;
        }
        cb(null, true);
    },
}).single("image");
