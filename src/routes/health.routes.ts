import { Router } from "express";
import { pool } from "../db/pool.ts";

const router = Router();

router.get("/", async (_req, res) => {
    const result = await pool.query("SELECT NOW() AS time");
    res.json({ status: "success", data: { message: "ok", time: result.rows[0].time } });
});

export default router;
