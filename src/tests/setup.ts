import { after, before } from "mocha";
import { ENV } from "../config/env.config.ts";
import { pool } from "../db/pool.ts";

before(async () => {
    if (ENV.DB_NAME !== "teamwork_test") {
        throw new Error(`Tests must run on teamwork_test, not ${ENV.DB_NAME}`);
    }
    await pool.query("TRUNCATE users, articles, gifs, comments, refresh_tokens RESTART IDENTITY");
});

after(async () => {
    await pool.end();
});
