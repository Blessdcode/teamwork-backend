import assert from "node:assert";
import {after, describe, it} from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";


after(async () => {
    await pool.end();
});

describe("GET /health", () => {
    it("says the API is running", async () => {
        const res = await request(app).get("/api/v1/health");

        assert.equal(res.status, 200);
        assert.equal(res.body.status, "success");
    });
});