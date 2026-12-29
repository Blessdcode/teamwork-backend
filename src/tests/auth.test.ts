import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";
import { signToken } from "../utils/token.ts";
import { hashToken } from "../utils/refresh-token.ts";

describe("POST /auth/signin", () => {
    before(async () => {
        const passwordHash = await bcrypt.hash("Test@1234", 4);

        await pool.query(
            `INSERT INTO users (first_name, last_name, email, password_hash, job_role, department, email_verified_on)
             VALUES ($1, $2, $3, $4, $5, $6, now())`,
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

    it("saves the refresh token as a hash", async () => {
        const res = await request(app)
            .post("/api/v1/auth/signin")
            .send({ email: "test@example.com", password: "Test@1234" });

        const { refreshToken } = res.body.data;
        assert.equal(typeof refreshToken, "string");

        const saved = await pool.query("SELECT token_hash FROM refresh_tokens");
        const hashes = saved.rows.map((row) => row.token_hash);

        assert.ok(hashes.includes(hashToken(refreshToken)));
        assert.ok(!hashes.includes(refreshToken));
    });
});

describe("POST /auth/create-user", () => {
    const adminToken = signToken({ userId: 1, isAdmin: true });
    const employeeToken = signToken({ userId: 2, isAdmin: false });

    const newUser = {
        firstName: "Ada",
        lastName: "Obi",
        email: "ada@example.com",
        password: "Ada@12345",
        jobRole: "Designer",
        department: "Product",
    };

    it("lets an admin create a user", async () => {
        const res = await request(app)
            .post("/api/v1/auth/create-user")
            .set("Authorization", `Bearer ${adminToken}`)
            .send(newUser);

        assert.equal(res.status, 201);
        assert.equal(res.body.status, "success");
        assert.equal(typeof res.body.data.userId, "number");
    });

    it("rejects an email that is already used", async () => {
        const res = await request(app)
            .post("/api/v1/auth/create-user")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ ...newUser, email: "test@example.com" });

        assert.equal(res.status, 409);
        assert.equal(res.body.status, "error");
    });

    it("rejects an employee", async () => {
        const res = await request(app)
            .post("/api/v1/auth/create-user")
            .set("Authorization", `Bearer ${employeeToken}`)
            .send({ ...newUser, email: "employee@example.com" });

        assert.equal(res.status, 403);
        assert.equal(res.body.status, "error");
    });

    it("rejects a request with no token", async () => {
        const res = await request(app)
            .post("/api/v1/auth/create-user")
            .send({ ...newUser, email: "notoken@example.com" });

        assert.equal(res.status, 401);
        assert.equal(res.body.status, "error");
    });

    it("rejects a weak password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/create-user")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ ...newUser, email: "weak@example.com", password: "pass123" });

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });
});

describe("PATCH /auth/change-password", () => {
    let token: string;

    const signinWith = (password: string) =>
        request(app).post("/api/v1/auth/signin").send({ email: "test@example.com", password });

    const changeWith = (currentPassword: string, newPassword: string) =>
        request(app)
            .patch("/api/v1/auth/change-password")
            .set("Authorization", `Bearer ${token}`)
            .send({ currentPassword, newPassword });

    before(async () => {
        const res = await signinWith("Test@1234");
        token = res.body.data.token;
    });

    it("rejects a wrong current password", async () => {
        const res = await changeWith("Wrong@1234", "Fresh@1234");

        assert.equal(res.status, 400);
        assert.equal(res.body.error, "current password is wrong");
    });

    it("rejects a weak new password", async () => {
        const res = await changeWith("Test@1234", "weak");

        assert.equal(res.status, 400);
        assert.match(res.body.error, /^Password must have/);
    });

    it("changes the password", async () => {
        const session = await signinWith("Test@1234");

        const res = await changeWith("Test@1234", "Fresh@1234");
        assert.equal(res.status, 200);

        const refreshed = await request(app)
            .post("/api/v1/auth/refresh")
            .send({ refreshToken: session.body.data.refreshToken });
        assert.equal(refreshed.status, 401);

        const oldSignin = await signinWith("Test@1234");
        assert.equal(oldSignin.status, 401);

        const newSignin = await signinWith("Fresh@1234");
        assert.equal(newSignin.status, 200);
    }).timeout(10_000);
});
