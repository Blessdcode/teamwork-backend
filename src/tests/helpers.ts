import { setTimeout } from "node:timers/promises";
import { pool } from "../db/pool.ts";
import { signToken } from "../utils/token.ts";

export const sentEmails: { to: string; text: string }[] = [];
export const deletedImages: string[] = [];

export const getEmailedCode = (to: string): string => {
    const email = sentEmails.findLast((mail) => mail.to === to);
    const code = email?.text.match(/[0-9a-f]{64}/)?.[0];

    if (!code) throw new Error(`No code was emailed to ${to}`);
    return code;
};

export const waitForNewCode = async (to: string, oldCode: string): Promise<string> => {
    const code = getEmailedCode(to);
    if (code !== oldCode) return code;

    await setTimeout(5);
    return waitForNewCode(to, oldCode);
};

export const createTestUser = async (email: string, isAdmin = false) => {
    const result = await pool.query(
        `INSERT INTO users (first_name, last_name, email, password_hash, job_role, department, is_admin)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        ["Test", "User", email, "not-a-real-hash", "Developer", "Engineering", isAdmin]
    );
    const userId: number = result.rows[0].id;

    return { userId, token: signToken({ userId, isAdmin }) };
};
