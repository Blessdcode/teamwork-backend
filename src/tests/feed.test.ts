import assert from "node:assert/strict";
import { before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { pool } from "../db/pool.ts";
import { createTestUser } from "./helpers.ts";

describe("GET /feed", () => {
    let token: string;

    before(async () => {
        const user = await createTestUser("feed-user@example.com");
        token = user.token;

        await pool.query("TRUNCATE articles, gifs, comments RESTART IDENTITY CASCADE");

        await pool.query(
            `INSERT INTO articles (title, article, author_id, created_on)
             VALUES ('Oldest', 'Text', $1, '2026-01-01'), ('Newest', 'Text', $1, '2026-01-03')`,
            [user.userId]
        );
        await pool.query(
            `INSERT INTO gifs (title, image_url, author_id, created_on)
             VALUES ('Middle', 'https://example.com/fake.gif', $1, '2026-01-02')`,
            [user.userId]
        );
    });

    it("shows articles and gifs together, newest first", async () => {
        const res = await request(app).get("/api/v1/feed").set("Authorization", `Bearer ${token}`);

        const titles = res.body.data.map((post: { title: string }) => post.title);

        assert.equal(res.status, 200);
        assert.deepEqual(titles, ["Newest", "Middle", "Oldest"]);
    });

    it("gives articles their text and gifs their url", async () => {
        const res = await request(app).get("/api/v1/feed").set("Authorization", `Bearer ${token}`);

        const [article, gif] = res.body.data;

        assert.equal(article.type, "article");
        assert.equal(article.article, "Text");
        assert.equal(gif.type, "gif");
        assert.equal(gif.url, "https://example.com/fake.gif");
    });
});
