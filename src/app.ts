import express, { type ErrorRequestHandler } from "express";
import { ENV } from "./config/env.config.ts";
import { pool } from "./db/pool.ts";

const app = express();
const BASE_URL = ENV.BASE_PATH;

app.use(express.json());
app.use(express.urlencoded());

app.get(`${BASE_URL}/health`, async (_req, res) => {
    const result = await pool.query("SELECT NOW() AS time");
    res.json({ status: "success", data: { message: "ok", time: result.rows[0].time } });
});

app.use((req, res) => {
    res.status(404).json({
        status: "error",
        error: `Route not found: ${req.method} ${req.path}`,
    });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Request body is not valid JSON" });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({ error: "Request body is too large" });
    }

    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
};

app.use(errorHandler);

export default app;
