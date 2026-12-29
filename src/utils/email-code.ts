import { randomBytes } from "node:crypto";
import { pool } from "../db/pool.ts";
import { hashToken } from "./refresh-token.ts";

// Only these two table names are allowed, so it is safe to put them in the SQL.
type CodeTable = "password_resets" | "email_verifications";

// Cancels the user's older codes, saves the hash of a new one and returns the real code.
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

// Deletes the code, so it works only once. Returns its user's id, or null if it is not valid.
export const consumeEmailCode = async (table: CodeTable, code: string): Promise<number | null> => {
    const result = await pool.query(
        `DELETE FROM ${table} WHERE token_hash = $1 AND expires_at > now() RETURNING user_id`,
        [hashToken(code)]
    );

    return result.rows[0]?.user_id ?? null;
};
