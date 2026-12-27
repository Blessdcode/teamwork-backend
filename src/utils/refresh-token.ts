import { createHash, randomBytes } from "node:crypto";
import { pool } from "../db/pool.ts";

export const hashToken = (token: string): string =>
    createHash("sha256").update(token).digest("hex");

export const createRefreshToken = async (userId: number): Promise<string> => {
    const token = randomBytes(32).toString("hex");

    await pool.query(
        `INSERT INTO refresh_tokens (token_hash, user_id, expires_at) 
        VALUES ($1, $2, now() + INTERVAL '7 days')
        `,
        [hashToken(token), userId]
    );

    return token;
};
