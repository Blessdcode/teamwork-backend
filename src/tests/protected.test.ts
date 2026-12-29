import assert from "node:assert/strict";
import { describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";

const protectedRoutes = [
    { method: "post", path: "/auth/create-user" },
    { method: "post", path: "/articles" },
    { method: "get", path: "/articles/1" },
    { method: "patch", path: "/articles/1" },
    { method: "delete", path: "/articles/1" },
    { method: "post", path: "/articles/1/comment" },
    { method: "post", path: "/gifs" },
    { method: "get", path: "/gifs/1" },
    { method: "delete", path: "/gifs/1" },
    { method: "post", path: "/gifs/1/comment" },
    { method: "get", path: "/feed" },
    { method: "patch", path: "/auth/change-password" },
    { method: "post", path: "/auth/resend-verification" },
    { method: "get", path: "/articles?tag=news" },
    { method: "post", path: "/flags" },
    { method: "get", path: "/flags" },
    { method: "delete", path: "/flags/article/1" },
] as const;

describe("Protected routes", () => {
    for (const { method, path } of protectedRoutes) {
        it(`${method.toUpperCase()} ${path} needs a token`, async () => {
            const res = await request(app)[method](`/api/v1${path}`);

            assert.equal(res.status, 401);
            assert.equal(res.body.status, "error");
        });
    }

    it("rejects a fake token", async () => {
        const res = await request(app)
            .get("/api/v1/feed")
            .set("Authorization", "Bearer not-a-real-token");

        assert.equal(res.status, 401);
        assert.equal(res.body.status, "error");
    });
});
