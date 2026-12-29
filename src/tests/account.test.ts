import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";
import { createRefreshToken } from "../utils/refresh-token.ts";
import { mailer } from "../utils/email.ts";
import { createTestUser, getEmailedCode, sentEmails, waitForNewCode } from "./helpers.ts";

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

        const res = await post("reset-password", {
            email,
            code: oldCode,
            newPassword: "Fresh@1234",
        });

        assert.equal(res.status, 400);
    });

    it("resets the password once and cancels old sessions", async () => {
        const refreshToken = await createRefreshToken(userId);
        const code = getEmailedCode(email);

        const weak = await post("reset-password", { email, code, newPassword: "weak" });
        assert.equal(weak.status, 400);

        const reset = await post("reset-password", { email, code, newPassword: "Fresh@1234" });
        assert.equal(reset.status, 200);

        const signin = await post("signin", { email, password: "Fresh@1234" });
        assert.equal(signin.status, 200);

        const refreshed = await post("refresh", { refreshToken });
        assert.equal(refreshed.status, 401);

        const again = await post("reset-password", { email, code, newPassword: "Other@1234" });
        assert.equal(again.status, 400);
    }).timeout(10_000);

    it("stops accepting a code after 5 wrong tries", async () => {
        await post("forgot-password", { email });
        const code = getEmailedCode(email);
        const wrongCode = code === "000000" ? "111111" : "000000";
        const body = { email, code: wrongCode, newPassword: "Other@1234" };

        await Promise.all(Array.from({ length: 5 }, () => post("reset-password", body)));

        const res = await post("reset-password", { ...body, code });

        assert.equal(res.status, 400);
    });

    it("rejects an expired code", async () => {
        await post("forgot-password", { email });
        await pool.query(
            "UPDATE password_resets SET expires_at = now() - INTERVAL '1 minute' WHERE user_id = $1",
            [userId]
        );

        const res = await post("reset-password", {
            email,
            code: getEmailedCode(email),
            newPassword: "Other@1234",
        });

        assert.equal(res.status, 400);
    });
});

describe("Email verification", () => {
    const email = "verify@example.com";
    const password = "Verify@1234";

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
    });

    it("emails a code to a new user, who cannot sign in yet", async () => {
        const res = await post("signin", { email, password });

        assert.equal(res.status, 403);
        assert.equal(res.body.error, "Please verify your email before you sign in");
        assert.ok(getEmailedCode(email));
    });

    it("does not reveal an unverified account to someone with a wrong password", async () => {
        const res = await post("signin", { email, password: "Wrong@1234" });

        assert.equal(res.status, 401);
    });

    it("rejects a wrong code", async () => {
        const res = await post("verify-email", { email, code: "wrong" });

        assert.equal(res.status, 400);
    });

    it("does not accept a verification code to reset a password", async () => {
        const res = await post("reset-password", {
            email,
            code: getEmailedCode(email),
            newPassword: "Fresh@1234",
        });

        assert.equal(res.status, 400);
    });

    it("gives the same reply for a real and an unknown email when resending", async () => {
        const oldCode = getEmailedCode(email);
        const real = await post("resend-verification", { email });
        const unknown = await post("resend-verification", { email: "nobody@example.com" });

        assert.equal(real.status, 200);
        assert.deepEqual(real.body, unknown.body);

        await waitForNewCode(email, oldCode);

        const old = await post("verify-email", { email, code: oldCode });
        assert.equal(old.status, 400);
    });

    it("lets the user sign in once verified", async () => {
        const res = await post("verify-email", { email, code: getEmailedCode(email) });
        assert.equal(res.status, 200);

        const signin = await post("signin", { email, password });
        assert.equal(signin.status, 200);
    });

    it("sends no more codes once verified", async () => {
        const sent = sentEmails.length;
        const res = await post("resend-verification", { email });

        assert.equal(res.status, 200);
        assert.equal(sentEmails.length, sent);
    });
});
