import assert from "node:assert/strict";
import { describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { ENV } from "../config/env.config.ts";

describe("CORS", () => {
    it("allows the frontend to send a token", async () => {
        const res = await request(app)
            .options("/api/v1/feed")
            .set("Origin", ENV.FRONTEND_ORIGIN)
            .set("Access-Control-Request-Method", "GET")
            .set("Access-Control-Request-Headers", "authorization");

        assert.equal(res.status, 204);
        assert.equal(res.headers["access-control-allow-origin"], ENV.FRONTEND_ORIGIN);
        assert.equal(res.headers["access-control-allow-headers"], "authorization");
    });

    it("lets the frontend read errors", async () => {
        const res = await request(app).get("/api/v1/feed").set("Origin", ENV.FRONTEND_ORIGIN);

        assert.equal(res.status, 401);
        assert.equal(res.headers["access-control-allow-origin"], ENV.FRONTEND_ORIGIN);
    });
});
