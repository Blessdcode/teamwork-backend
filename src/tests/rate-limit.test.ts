import assert from "node:assert/strict";
import { describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";

const countBlocked = async (times: number, path: string, body: object) => {
    const responses = await Promise.all(
        Array.from({ length: times }, () => request(app).post(`/api/v1/auth/${path}`).send(body))
    );

    return responses.filter((res) => res.status === 429).length;
};

describe("Rate limiting", () => {
    it("allows 10 wrong sign ins, then blocks", async () => {
        const body = { email: "nobody@example.com", password: "Wrong@1234" };

        assert.equal(await countBlocked(11, "signin", body), 1);
    });

    it("allows 5 requests for a code, then blocks", async () => {
        const body = { email: "nobody@example.com" };

        assert.equal(await countBlocked(6, "forgot-password", body), 1);
    });

    it("allows 5 requests to resend a code, then blocks", async () => {
        const body = { email: "nobody@example.com" };

        assert.equal(await countBlocked(6, "resend-verification", body), 1);
    });
});
