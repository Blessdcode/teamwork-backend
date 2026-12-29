import { randomBytes } from "node:crypto";
import { pool } from "../db/pool.ts";
import { hashToken } from "./refresh-token.ts";

type CodeTable = "password_resets" | "email_verifications";

export const createEmailCode = async (
    table: CodeTable,
    userId: number,
    hours: number
): Promise<string> => {
    const code = randomBytes(32).toString("hex");

    await pool.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId]);
    await pool.query(
        `INSERT INTO ${table} (token_hash, user_id, expires_at)
         VALUES ($1, $2, now() + make_interval(hours => $3))`,
        [hashToken(code), userId, hours]
    );

    return code;
};

export const consumeEmailCode = async (table: CodeTable, code: string): Promise<number | null> => {
    const result = await pool.query(
        `DELETE FROM ${table} WHERE token_hash = $1 AND expires_at > now() RETURNING user_id`,
        [hashToken(code)]
    );

    return result.rows[0]?.user_id ?? null;
};
