import assert from "node:assert/strict";
import { describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { openapi } from "../docs/openapi.ts";

describe("API docs", () => {
    it("shows the docs page", async () => {
        const res = await request(app).get("/docs/");

        assert.equal(res.status, 200);
        assert.match(res.text, /swagger-ui/);
    });

    it("sends visitors from the home page to the docs", async () => {
        const res = await request(app).get("/");

        assert.equal(res.status, 302);
        assert.equal(res.headers.location, "/docs");
    });

    const methods = ["get", "post", "patch", "delete"] as const;

    for (const [path, item] of Object.entries(openapi.paths)) {
        const url = `/api/v1${path.replace("{type}", "gif").replace(/\{\w+\}/, "1")}`;

        for (const method of methods.filter((name) => name in item)) {
            it(`describes a route that exists: ${method.toUpperCase()} ${path}`, async () => {
                const res = await request(app)[method](url);
                const { error = "" } = res.body;

                assert.ok(!error.startsWith("Route not found"));
            });
        }
    }
});
