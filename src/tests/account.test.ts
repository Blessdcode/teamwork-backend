import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";
import { createRefreshToken } from "../utils/refresh-token.ts";
import { mailer } from "../utils/email.ts";
import { createTestUser, getEmailedCode, sentEmails } from "./helpers.ts";

const post = (path: string, body: object) => request(app).post(`/api/v1/auth/${path}`).send(body);

describe("Forgot and reset password", () => {
    const email = "forgot@example.com";
    let userId: number;

    before(async () => {
        const user = await createTestUser(email);
        userId = user.userId;
    });

    it("gives the same reply for a real and an unknown email", async () => {
        const real = await post("forgot-password", { email });
        const unknown = await post("forgot-password", { email: "nobody@example.com" });

        assert.equal(real.status, 200);
        assert.equal(unknown.status, 200);
        assert.deepEqual(real.body, unknown.body);
        assert.ok(!sentEmails.some((mail) => mail.to === "nobody@example.com"));
    });

    it("rejects a missing email", async () => {
        const res = await post("forgot-password", {});

        assert.equal(res.status, 400);
    });

    it("still replies if the email cannot be sent", async () => {
        const { sendMail } = mailer;
        const { error } = console;
        mailer.sendMail = async () => {
            throw new Error("mail server is down");
        };
        console.error = () => {};

        const res = await post("forgot-password", { email });

        mailer.sendMail = sendMail;
        console.error = error;
        assert.equal(res.status, 200);
    });

    it("only accepts the newest code", async () => {
        await post("forgot-password", { email });
        const oldCode = getEmailedCode(email);
        await post("forgot-password", { email });

        const res = await post("reset-password", { code: oldCode, newPassword: "Fresh@1234" });

        assert.equal(res.status, 400);
    });

    it("resets the password once and cancels old sessions", async () => {
        const refreshToken = await createRefreshToken(userId);
        const code = getEmailedCode(email);

        const weak = await post("reset-password", { code, newPassword: "weak" });
        assert.equal(weak.status, 400);

        const reset = await post("reset-password", { code, newPassword: "Fresh@1234" });
        assert.equal(reset.status, 200);

        const signin = await post("signin", { email, password: "Fresh@1234" });
        assert.equal(signin.status, 200);

        const refreshed = await post("refresh", { refreshToken });
        assert.equal(refreshed.status, 401);

        const again = await post("reset-password", { code, newPassword: "Other@1234" });
        assert.equal(again.status, 400);
    }).timeout(10_000);

    it("rejects an expired code", async () => {
        await post("forgot-password", { email });
        await pool.query(
            "UPDATE password_resets SET expires_at = now() - INTERVAL '1 minute' WHERE user_id = $1",
            [userId]
        );

        const res = await post("reset-password", {
            code: getEmailedCode(email),
            newPassword: "Other@1234",
        });

        assert.equal(res.status, 400);
    });
});

describe("Email verification", () => {
    const email = "verify@example.com";
    const password = "Verify@1234";
    let token: string;

    before(async () => {
        const admin = await createTestUser("verify-admin@example.com", true);

        await request(app)
            .post("/api/v1/auth/create-user")
            .set("Authorization", `Bearer ${admin.token}`)
            .send({
                firstName: "Vera",
                lastName: "Fy",
                email,
                password,
                jobRole: "Designer",
                department: "Product",
            });
        const res = await post("signin", { email, password });
        token = res.body.data.token;
    });

    const resend = () =>
        request(app)
            .post("/api/v1/auth/resend-verification")
            .set("Authorization", `Bearer ${token}`);

    it("emails a code to a new user, who starts unverified", async () => {
        const res = await post("signin", { email, password });

        assert.equal(res.body.data.emailVerified, false);
        assert.ok(getEmailedCode(email));
    });

    it("rejects a wrong code", async () => {
        const res = await post("verify-email", { code: "wrong" });

        assert.equal(res.status, 400);
    });

    it("does not accept a verification code to reset a password", async () => {
        const res = await post("reset-password", {
            code: getEmailedCode(email),
            newPassword: "Fresh@1234",
        });

        assert.equal(res.status, 400);
    });

    it("verifies the email with a new code", async () => {
        const oldCode = getEmailedCode(email);
        assert.equal((await resend()).status, 200);

        const old = await post("verify-email", { code: oldCode });
        assert.equal(old.status, 400);

        const res = await post("verify-email", { code: getEmailedCode(email) });
        assert.equal(res.status, 200);

        const signin = await post("signin", { email, password });
        assert.equal(signin.body.data.emailVerified, true);
    });

    it("does not send another code once verified", async () => {
        const res = await resend();

        assert.equal(res.status, 409);
    });
});
