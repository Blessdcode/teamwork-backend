import type { RequestHandler } from "express";
import createError from "http-errors";
import { pool } from "../db/pool.ts";
import bcrypt from "bcrypt";
import { signToken } from "../utils/token.ts";
import { HTTPSTATUS } from "../config/http.config.ts";
import { getPasswordError } from "../utils/validate-password.ts";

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
        "SELECT id, password_hash, is_admin FROM users WHERE email = $1",
        [email.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        throw createError(HTTPSTATUS.UNAUTHORIZED, "Invalid email or password");
    }

    const token = signToken({ userId: user.id, isAdmin: user.is_admin });
    res.json({ status: "success", data: { token, userId: user.id } });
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
        RETURNING id, is_admin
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

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: {
            message: "User account successfully created",
            token,
            userId: user.id,
        },
    });
};
