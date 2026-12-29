import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";
import { createRefreshToken, hashToken } from "../utils/refresh-token.ts";
import { createTestUser } from "./helpers.ts";

describe("Refresh and logout", () => {
    let userId: number;

    const send = (path: string, refreshToken?: string) =>
        request(app).post(`/api/v1/auth/${path}`).send({ refreshToken });

    before(async () => {
        const user = await createTestUser("refresh@example.com");
        userId = user.userId;
    });

    it("gives new tokens that work", async () => {
        const oldToken = await createRefreshToken(userId);
        const res = await send("refresh", oldToken);

        assert.equal(res.status, 200);
        assert.notEqual(res.body.data.refreshToken, oldToken);

        const feed = await request(app)
            .get("/api/v1/feed")
            .set("Authorization", `Bearer ${res.body.data.token}`);
        assert.equal(feed.status, 200);
    });

    it("lets a refresh token be used only once", async () => {
        const token = await createRefreshToken(userId);
        const first = await send("refresh", token);
        const second = await send("refresh", token);

        assert.equal(first.status, 200);
        assert.equal(second.status, 401);
    });

    it("rejects an expired refresh token", async () => {
        const token = await createRefreshToken(userId);
        await pool.query(
            "UPDATE refresh_tokens SET expires_at = now() - INTERVAL '1 minute' WHERE token_hash = $1",
            [hashToken(token)]
        );
        const res = await send("refresh", token);

        assert.equal(res.status, 401);
    });

    it("rejects a missing refresh token", async () => {
        const res = await send("refresh");

        assert.equal(res.status, 400);
    });

    it("stops the refresh token working after logout", async () => {
        const token = await createRefreshToken(userId);
        const logout = await send("logout", token);
        const res = await send("refresh", token);

        assert.equal(logout.status, 200);
        assert.equal(res.status, 401);
    });
});
