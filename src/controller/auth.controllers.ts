import type { RequestHandler } from "express";
import createError from "http-errors";
import { pool } from "../db/pool.ts";
import bcrypt from "bcrypt";
import { signToken } from "../utils/token.ts";

export const signin: RequestHandler = async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string") {
        throw createError(400, "Email and password are required");
    }

    const result = await pool.query(
        "SELECT id, password_hash, is_admin FROM users WHERE email = $1",
        [email.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        throw createError(401, "Invalid email or password");
    }

    const token = signToken({ userId: user.id, isAdmin: user.is_admin });
    res.json({ status: "success", data: { token, userId: user.id } });
};
