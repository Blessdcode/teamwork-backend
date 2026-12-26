import { pool } from "../db/pool.ts";
import { signToken } from "../utils/token.ts";

export const createTestUser = async (email: string) => {
    const result = await pool.query(
        `INSERT INTO users (first_name, last_name, email, password_hash, job_role, department)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        ["Test", "User", email, "not-a-real-hash", "Developer", "Engineering"]
    );
    const userId: number = result.rows[0].id;

    return { userId, token: signToken({ userId, isAdmin: false }) };
};
