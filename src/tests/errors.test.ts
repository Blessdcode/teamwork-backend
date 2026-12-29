import assert from "node:assert/strict";
import { describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { signToken } from "../utils/token.ts";

describe("Errors", () => {
    it("returns 404 for a route that does not exist", async () => {
        const res = await request(app).get("/api/v1/nothing-here");

        assert.equal(res.status, 404);
        assert.equal(res.body.status, "error");
    });

    it("rejects a body that is not valid JSON", async () => {
        const res = await request(app)
            .post("/api/v1/auth/signin")
            .set("Content-Type", "application/json")
            .send('{ "email": ');

        assert.equal(res.status, 400);
        assert.equal(res.body.error, "Request body is not valid JSON");
    });

    it("rejects a gif over 5 MB", async () => {
        const res = await request(app)
            .post("/api/v1/gifs")
            .set("Authorization", `Bearer ${signToken({ userId: 1, isAdmin: false })}`)
            .field("title", "Too big")
            .attach("image", Buffer.alloc(5 * 1024 * 1024 + 1), {
                filename: "big.gif",
                contentType: "image/gif",
            });

        assert.equal(res.status, 413);
        assert.equal(res.body.error, "File must be 5 MB or less");
    });
});
