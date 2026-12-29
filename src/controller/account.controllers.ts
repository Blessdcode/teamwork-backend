import type { RequestHandler } from "express";
import createError from "http-errors";
import bcrypt from "bcrypt";
import { HTTPSTATUS } from "../config/http.config.ts";
import { pool } from "../db/pool.ts";
import { sendEmail } from "../utils/email.ts";
import { consumeEmailCode, createEmailCode } from "../utils/email-code.ts";
import { getPasswordError } from "../utils/validate-password.ts";

export const sendVerificationEmail = async (userId: number, email: string): Promise<void> => {
    const code = await createEmailCode("email_verifications", userId, 24);

    await sendEmail(
        email,
        "Verify your Teamwork email",
        `Use this code to verify your email: ${code}\n\nIt works once and expires in 24 hours.`
    );
};

export const forgotPassword: RequestHandler = async (req, res) => {
    const { email } = req.body ?? {};

    if (typeof email !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "email is required");
    }

    const found = await pool.query("SELECT id, email FROM users WHERE email = $1", [
        email.toLowerCase(),
    ]);
    const user = found.rows[0];

    if (user) {
        const code = await createEmailCode("password_resets", user.id, 1);

        // Not awaited: waiting would make real accounts reply more slowly and give them away.
        sendEmail(
            user.email,
            "Reset your Teamwork password",
            `Use this code to reset your password: ${code}\n\nIt works once and expires in 1 hour. If you did not ask for this, ignore this email.`
        ).catch(console.error);
    }

    // The reply is always the same, so nobody can find out which emails have an account.
    res.json({
        status: "success",
        data: { message: "If that email has an account, we have sent a reset code" },
    });
};

export const resetPassword: RequestHandler = async (req, res) => {
    const { code, newPassword } = req.body ?? {};

    if (typeof code !== "string" || typeof newPassword !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "code and newPassword are required");
    }

    // Checked before the code is used, so a weak password does not waste it.
    const passwordError = getPasswordError(newPassword);

    if (passwordError) {
        throw createError(HTTPSTATUS.BAD_REQUEST, passwordError);
    }

    const userId = await consumeEmailCode("password_resets", code);

    if (!userId) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "This code is invalid or has expired");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hashedPassword, userId]);
    await pool.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);

    res.json({ status: "success", data: { message: "Password successfully reset" } });
};

export const verifyEmail: RequestHandler = async (req, res) => {
    const { code } = req.body ?? {};

    if (typeof code !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "code is required");
    }

    const userId = await consumeEmailCode("email_verifications", code);

    if (!userId) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "This code is invalid or has expired");
    }

    await pool.query("UPDATE users SET email_verified_on = now() WHERE id = $1", [userId]);

    res.json({ status: "success", data: { message: "Email successfully verified" } });
};

export const resendVerification: RequestHandler = async (req, res) => {
    const { userId } = req.user!;

    const found = await pool.query("SELECT email, email_verified_on FROM users WHERE id = $1", [
        userId,
    ]);
    const user = found.rows[0];

    if (!user) {
        throw createError(HTTPSTATUS.NOT_FOUND, "User not found");
    }
    if (user.email_verified_on) {
        throw createError(HTTPSTATUS.CONFLICT, "Email is already verified");
    }

    await sendVerificationEmail(userId, user.email);

    res.json({ status: "success", data: { message: "Verification code sent" } });
};
