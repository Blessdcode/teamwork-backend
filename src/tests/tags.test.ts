import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { createTestUser } from "./helpers.ts";

describe("Article tags", () => {
    let token: string;
    let articleId: number;

    const create = (body: object) =>
        request(app)
            .post("/api/v1/articles")
            .set("Authorization", `Bearer ${token}`)
            .send({ title: "Title", article: "Text", ...body });

    const edit = (body: object) =>
        request(app)
            .patch(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${token}`)
            .send(body);

    const list = (query: string) =>
        request(app).get(`/api/v1/articles${query}`).set("Authorization", `Bearer ${token}`);

    before(async () => {
        const user = await createTestUser("tags@example.com");
        token = user.token;
    });

    it("saves a tag in lowercase", async () => {
        const res = await create({ tag: " Sport " });
        articleId = res.body.data.articleId;

        assert.equal(res.status, 201);
        assert.equal(res.body.data.tag, "sport");
    });

    it("shows only the articles with that tag", async () => {
        await create({ tag: "music" });
        await create({});

        const res = await list("?tag=SPORT");

        assert.equal(res.status, 200);
        assert.deepEqual(
            res.body.data.map((article: { id: number }) => article.id),
            [articleId]
        );
    });

    it("keeps the tag when only the title is edited, and can remove it", async () => {
        const title = await edit({ title: "New title" });
        assert.equal(title.body.data.tag, "sport");

        const removed = await edit({ tag: "" });
        assert.equal(removed.body.data.tag, null);
    });

    it("rejects a missing tag and a tag that is too long", async () => {
        assert.equal((await list("")).status, 400);
        assert.equal((await create({ tag: "a".repeat(51) })).status, 400);
    });
});
