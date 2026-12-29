import { v2 as cloudinary } from "cloudinary";
import { after, before, beforeEach } from "mocha";
import { ENV } from "../config/env.config.ts";
import { pool } from "../db/pool.ts";
import { deletedImages, sentEmails } from "./helpers.ts";
import { mailer } from "../utils/email.ts";
import { resetLimits } from "../middlewares/rate-limit.middleware.ts";

before(async () => {
    if (ENV.DB_NAME !== "teamwork_test") {
        throw new Error(`Tests must run on teamwork_test, not ${ENV.DB_NAME}`);
    }
    // CASCADE also empties every table that points to these ones.
    await pool.query("TRUNCATE users, articles, gifs, comments RESTART IDENTITY CASCADE");

    // Keep emails in a list instead of sending them.
    mailer.sendMail = (async (mail: { to: string; text: string }) => {
        sentEmails.push(mail);
    }) as unknown as typeof mailer.sendMail;

    cloudinary.uploader.destroy = async (publicId: string) => {
        deletedImages.push(publicId);
        return { result: "ok" };
    };
});

beforeEach(resetLimits);

after(async () => {
    await pool.end();
});
