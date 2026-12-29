import assert from "node:assert/strict";
import { describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";

describe("GET /health", () => {
    it("says the API is running", async () => {
        const res = await request(app).get("/api/v1/health");

        assert.equal(res.status, 200);
        assert.equal(res.body.status, "success");
    });
});
