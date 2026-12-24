import express, { type ErrorRequestHandler } from "express";
import { ENV } from "./config/env.config.ts";
import { pool } from "./db/pool.ts";
import routes from "./routes/index.ts";

const app = express();
const BASE_URL = ENV.BASE_PATH;

app.use(express.json());
app.use(express.urlencoded());

app.get(`${BASE_URL}/health`, async (_req, res) => {
    const result = await pool.query("SELECT NOW() AS time");
    res.json({ status: "success", data: { message: "ok", time: result.rows[0].time } });
});

app.use(BASE_URL, routes);

app.use((req, res) => {
    res.status(404).json({
        status: "error",
        error: `Route not found: ${req.method} ${req.path}`,
    });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ status: "error", error: "Request body is not valid JSON" });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({ status: "error", error: "Request body is too large" });
    }

    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ status: "error", error: err.message });
    }

    console.error(err);
    res.status(500).json({ status: "error", error: "Something went wrong" });
};

app.use(errorHandler);

export default app;
