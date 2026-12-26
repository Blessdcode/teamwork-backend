import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { createTestUser } from "./helpers.ts";

describe("Articles", () => {
    let authorToken: string;
    let otherToken: string;
    let otherId: number;
    let articleId: number;

    before(async () => {
        const author = await createTestUser("article-author@example.com");
        const other = await createTestUser("article-other@example.com");
        authorToken = author.token;
        otherToken = other.token;
        otherId = other.userId;
    });

    it("creates an article", async () => {
        const res = await request(app)
            .post("/api/v1/articles")
            .set("Authorization", `Bearer ${authorToken}`)
            .send({ title: "My title", article: "My text" });

        assert.equal(res.status, 201);
        assert.equal(res.body.status, "success");
        assert.equal(res.body.data.title, "My title");
        assert.equal(res.body.data.article, "My text");

        articleId = res.body.data.articleId;
    });

    it("rejects an article with no title", async () => {
        const res = await request(app)
            .post("/api/v1/articles")
            .set("Authorization", `Bearer ${authorToken}`)
            .send({ article: "My text" });

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });

    it("rejects an article with no text", async () => {
        const res = await request(app)
            .post("/api/v1/articles")
            .set("Authorization", `Bearer ${authorToken}`)
            .send({ title: "My title" });

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });

    it("shows an article with no comments", async () => {
        const res = await request(app)
            .get(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${otherToken}`);

        assert.equal(res.status, 200);
        assert.equal(res.body.data.id, articleId);
        assert.deepEqual(res.body.data.comments, []);
    });

    it("rejects an id that is not a number", async () => {
        const res = await request(app)
            .get("/api/v1/articles/abc")
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });

    it("lets another user comment on it", async () => {
        const res = await request(app)
            .post(`/api/v1/articles/${articleId}/comment`)
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ comment: "Nice article" });

        assert.equal(res.status, 201);
        assert.equal(res.body.data.comment, "Nice article");
        assert.equal(res.body.data.articleTitle, "My title");
    });

    it("rejects an empty comment", async () => {
        const res = await request(app)
            .post(`/api/v1/articles/${articleId}/comment`)
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ comment: " " });

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });

    it("shows the article with its comment", async () => {
        const res = await request(app)
            .get(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 200);
        assert.equal(res.body.data.comments.length, 1);
        assert.equal(res.body.data.comments[0].comment, "Nice article");
        assert.equal(res.body.data.comments[0].authorId, otherId);
    });

    it("stops another user from editing it", async () => {
        const res = await request(app)
            .patch(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ title: "Hacked" });

        assert.equal(res.status, 403);
        assert.equal(res.body.status, "error");
    });

    it("lets the author edit only the title", async () => {
        const res = await request(app)
            .patch(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${authorToken}`)
            .send({ title: "New title" });

        assert.equal(res.status, 200);
        assert.equal(res.body.data.title, "New title");
        assert.equal(res.body.data.article, "My text");
    });

    it("stops another user from deleting it", async () => {
        const res = await request(app)
            .delete(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${otherToken}`);

        assert.equal(res.status, 403);
        assert.equal(res.body.status, "error");
    });

    it("lets the author delete it", async () => {
        const res = await request(app)
            .delete(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 200);
        assert.equal(res.body.status, "success");
    });

    it("returns 404 once it is deleted", async () => {
        const res = await request(app)
            .get(`/api/v1/articles/${articleId}`)
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 404);
        assert.equal(res.body.status, "error");
    });
});
