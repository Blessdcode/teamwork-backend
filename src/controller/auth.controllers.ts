import type { RequestHandler } from "express";
import createError from "http-errors";
import bcrypt from "bcrypt";
import { pool } from "../db/pool.ts";
import { signToken } from "../utils/token.ts";
import { HTTPSTATUS } from "../config/http.config.ts";
import { getPasswordError } from "../utils/validate-password.ts";
import { createRefreshToken, hashToken } from "../utils/refresh-token.ts";
import { sendVerificationEmail } from "./account.controllers.ts";

interface CreateUserBody {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    gender?: string;
    jobRole: string;
    department: string;
    address?: string;
}

const requiredFields: (keyof CreateUserBody)[] = [
    "firstName",
    "lastName",
    "email",
    "password",
    "jobRole",
    "department",
];

export const signin: RequestHandler = async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "Email and password are required");
    }

    const result = await pool.query(
        "SELECT id, password_hash, is_admin, email_verified_on FROM users WHERE email = $1",
        [email.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        throw createError(HTTPSTATUS.UNAUTHORIZED, "Invalid email or password");
    }

    const token = signToken({ userId: user.id, isAdmin: user.is_admin });

    const refreshToken = await createRefreshToken(user.id);

    res.json({
        status: "success",
        data: {
            token,
            refreshToken,
            userId: user.id,
            emailVerified: user.email_verified_on !== null,
        },
    });
};

export const createUser: RequestHandler = async (req, res) => {
    const body = req.body ?? {};

    for (const field of requiredFields) {
        if (typeof body[field] !== "string" || body[field].trim() === "") {
            throw createError(HTTPSTATUS.BAD_REQUEST, `${field} is required`);
        }
    }

    const { email, password, firstName, lastName, gender, jobRole, department, address } = body;
    const passwordError = getPasswordError(password);

    if (passwordError) {
        throw createError(HTTPSTATUS.BAD_REQUEST, passwordError);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await pool.query(
        `INSERT INTO users (first_name, last_name, email, password_hash, gender, job_role, department, address)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, is_admin
        `,
        [
            firstName,
            lastName,
            email.toLowerCase(),
            hashedPassword,
            gender,
            jobRole,
            department,
            address,
        ]
    );

    const user = result.rows[0];
    if (!user) {
        throw createError(HTTPSTATUS.CONFLICT, "Email is already in use");
    }
    const token = signToken({ userId: user.id, isAdmin: user.is_admin });

    // The account is already saved, so a mail problem should not make this request fail.
    sendVerificationEmail(user.id, user.email).catch(console.error);

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: {
            message: "User account successfully created",
            token,
            userId: user.id,
        },
    });
};

export const changePassword: RequestHandler = async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "current password and new password are required");
    }

    const passwordError = getPasswordError(newPassword);

    if (passwordError) {
        throw createError(HTTPSTATUS.BAD_REQUEST, passwordError);
    }
    if (newPassword === currentPassword) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "new password must be different");
    }

    const { userId } = req.user!;

    const found = await pool.query("SELECT password_hash FROM users WHERE id = $1", [userId]);

    const user = found.rows[0];

    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "current password is wrong");
    }

    const hashPassword = await bcrypt.hash(newPassword, 12);

    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hashPassword, userId]);
    await pool.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);

    res.json({
        status: "success",
        data: { message: "password successfully changed" },
    });
};

export const refresh: RequestHandler = async (req, res) => {
    const { refreshToken } = req.body ?? {};

    if (typeof refreshToken !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "refreshToken is required");
    }

    const deleted = await pool.query(
        "DELETE FROM refresh_tokens WHERE token_hash = $1 AND expires_at > now() RETURNING user_id",
        [hashToken(refreshToken)]
    );

    const session = deleted.rows[0];

    if (!session) {
        throw createError(HTTPSTATUS.UNAUTHORIZED, "Please sign in again");
    }

    const found = await pool.query("SELECT id, is_admin FROM users WHERE id = $1", [
        session.user_id,
    ]);
    const user = found.rows[0];

    const token = signToken({ userId: user.id, isAdmin: user.is_admin });
    const newRefreshToken = await createRefreshToken(user.id);

    res.json({ status: "success", data: { token, refreshToken: newRefreshToken } });
};

export const logout: RequestHandler = async (req, res) => {
    const { refreshToken } = req.body ?? {};

    if (typeof refreshToken !== "string") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "refreshToken is required");
    }

    await pool.query("DELETE FROM refresh_tokens WHERE token_hash = $1", [hashToken(refreshToken)]);

    res.json({ status: "success", data: { message: "Successfully logged out" } });
};
