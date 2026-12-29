import { createHmac, randomInt } from "node:crypto";
import { ENV } from "../config/env.config.ts";
import { pool } from "../db/pool.ts";

type CodeTable = "password_resets" | "email_verifications";

const MAX_ATTEMPTS = 5;

const hashCode = (userId: number, code: string): string =>
    createHmac("sha256", ENV.JWT_SECRET).update(`${userId}:${code}`).digest("hex");

export const createEmailCode = async (
    table: CodeTable,
    userId: number,
    minutes: number
): Promise<string> => {
    const code = randomInt(1_000_000).toString().padStart(6, "0");

    await pool.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId]);
    await pool.query(
        `INSERT INTO ${table} (token_hash, user_id, expires_at)
         VALUES ($1, $2, now() + make_interval(mins => $3))`,
        [hashCode(userId, code), userId, minutes]
    );

    return code;
};

export const consumeEmailCode = async (
    table: CodeTable,
    email: string,
    code: string
): Promise<number | null> => {
    const found = await pool.query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
    const user = found.rows[0];

    if (!user) return null;

    // Count the try before checking the code, so guesses sent together are all counted.
    await pool.query(`UPDATE ${table} SET attempts = attempts + 1 WHERE user_id = $1`, [user.id]);

    const result = await pool.query(
        `DELETE FROM ${table}
         WHERE user_id = $1 AND token_hash = $2 AND expires_at > now() AND attempts <= $3
         RETURNING user_id`,
        [user.id, hashCode(user.id, code), MAX_ATTEMPTS]
    );

    return result.rows[0]?.user_id ?? null;
};
