import pg from "pg";
import { ENV } from "../config/env.config.ts";

export const pool = new pg.Pool({
    host: ENV.DB_HOST,
    port: Number(ENV.DB_PORT),
    database: ENV.DB_NAME,
    user: ENV.DB_USER,
    password: ENV.DB_PASSWORD,
    ssl: ENV.DB_SSL === "true",
});

pool.on("error", (err: Error) => {
    console.error("Unexpected error on idle client", err);
});
