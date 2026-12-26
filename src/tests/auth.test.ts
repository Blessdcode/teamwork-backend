import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";

describe("POST /auth/signin", () => {
    before(async () => {
        const passwordHash = await bcrypt.hash("Test@1234", 4);

        await pool.query(
            `INSERT INTO users (first_name, last_name, email, password_hash, job_role, department)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            ["Test", "User", "test@example.com", passwordHash, "Developer", "Engineering"]
        );
    });

    it("signs in with the correct password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/signin")
            .send({ email: "test@example.com", password: "Test@1234" });

        assert.equal(res.status, 200);
        assert.equal(res.body.status, "success");
        assert.equal(typeof res.body.data.token, "string");
    });

    it("rejects a wrong password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/signin")
            .send({ email: "test@example.com", password: "Test23" });

        assert.equal(res.status, 401);
        assert.equal(res.body.status, "error");
    });

    it("rejects a missing password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/signin")
            .send({ email: "test@example.com" });

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });
});
