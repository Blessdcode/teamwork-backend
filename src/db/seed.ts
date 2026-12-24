import bcrypt from "bcrypt";
import { getEnv } from "../utils/get-env.ts";
import { pool } from "./pool.ts";

const email = getEnv("ADMIN_EMAIL").toLocaleLowerCase();
const password_hash = await bcrypt.hash(getEnv("ADMIN_PASSWORD"), 12);

const result = await pool.query(
    `INSERT INTO users (first_name, last_name, email, password_hash, job_role, department, is_admin)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (email) DO NOTHING`,
    ["Admin", "User", email, password_hash, "Administrator", "Management", true]
);

console.log(result.rowCount === 1 ? "Admin created" : "Admin already exists");
await pool.end();
