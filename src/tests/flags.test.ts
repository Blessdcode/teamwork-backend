import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";
import { createTestUser, deletedImages } from "./helpers.ts";

describe("Flags", () => {
    const tokens = { user: "", admin: "" };
    const ids: Record<string, number> = {};

    const flag = (body: object) =>
        request(app)
            .post("/api/v1/flags")
            .set("Authorization", `Bearer ${tokens.user}`)
            .send({ reason: "Not suitable", ...body });

    const remove = (type: string, token: string) =>
        request(app)
            .delete(`/api/v1/flags/${type}/${ids[type]}`)
            .set("Authorization", `Bearer ${token}`);

    before(async () => {
        const user = await createTestUser("flag-user@example.com");
        const admin = await createTestUser("flag-admin@example.com", true);
        tokens.user = user.token;
        tokens.admin = admin.token;

        const article = await pool.query(
            "INSERT INTO articles (title, article, author_id) VALUES ('Bad', 'Text', $1) RETURNING id",
            [user.userId]
        );
        const gif = await pool.query(
            "INSERT INTO gifs (title, image_url, author_id) VALUES ('Bad gif', 'x', $1) RETURNING id",
            [user.userId]
        );
        const comment = await pool.query(
            "INSERT INTO comments (comment, author_id, gif_id) VALUES ('Rude', $1, $2) RETURNING id",
            [user.userId, gif.rows[0].id]
        );
        ids.article = article.rows[0].id;
        ids.gif = gif.rows[0].id;
        ids.comment = comment.rows[0].id;
    });

    it("does not let an admin delete something that is not flagged", async () => {
        const res = await remove("article", tokens.admin);

        assert.equal(res.status, 404);
    });

    // Comment comes before gif, because deleting the gif would delete its comment too.
    for (const type of ["article", "comment", "gif"]) {
        it(`flags a ${type}, which only an admin can then delete`, async () => {
            const flagged = await flag({ type, id: ids[type] });
            assert.equal(flagged.status, 201);

            const again = await flag({ type, id: ids[type] });
            assert.equal(again.status, 409);

            const byUser = await remove(type, tokens.user);
            assert.equal(byUser.status, 403);

            const byAdmin = await remove(type, tokens.admin);
            assert.equal(byAdmin.status, 200);

            const missing = await flag({ type, id: ids[type] });
            assert.equal(missing.status, 404);
        });
    }

    it("deletes the image of a flagged gif too", () => {
        assert.ok(deletedImages.includes("teamwork/x"));
    });

    it("rejects an unknown type and a missing reason", async () => {
        const type = await flag({ type: "users", id: 1 });
        const reason = await flag({ type: "gif", id: 1, reason: " " });

        assert.equal(type.status, 400);
        assert.equal(reason.status, 400);
    });

    it("shows the flags to admins only", async () => {
        const article = await request(app)
            .post("/api/v1/articles")
            .set("Authorization", `Bearer ${tokens.user}`)
            .send({ title: "Flag me", article: "Text" });
        await flag({ type: "article", id: article.body.data.articleId });

        const list = (token: string) =>
            request(app).get("/api/v1/flags").set("Authorization", `Bearer ${token}`);
        const forUser = await list(tokens.user);
        const forAdmin = await list(tokens.admin);

        assert.equal(forUser.status, 403);
        assert.equal(forAdmin.status, 200);
        assert.equal(forAdmin.body.data.length, 1);
        assert.equal(forAdmin.body.data[0].type, "article");
        assert.equal(forAdmin.body.data[0].content, "Flag me");
    });
});
