import assert from "node:assert/strict";
import { v2 as cloudinary } from "cloudinary";
import { after, before, describe, it } from "mocha";
import request from "supertest";
import app from "../app.ts";
import { createTestUser, deletedImages } from "./helpers.ts";

const FAKE_URL = "https://example.com/fake.gif";
const gifFile = Buffer.from("GIF89a");

describe("Gifs", () => {
    const realUpload = cloudinary.uploader.upload;
    let uploadCount = 0;
    let authorToken: string;
    let otherToken: string;
    let otherId: number;
    let gifId: number;

    before(async () => {
        cloudinary.uploader.upload = (async () => {
            uploadCount += 1;
            return { secure_url: FAKE_URL };
        }) as unknown as typeof realUpload;

        const author = await createTestUser("gif-author@example.com");
        const other = await createTestUser("gif-other@example.com");
        authorToken = author.token;
        otherToken = other.token;
        otherId = other.userId;
    });

    after(() => {
        cloudinary.uploader.upload = realUpload;
    });

    it("creates a gif", async () => {
        const res = await request(app)
            .post("/api/v1/gifs")
            .set("Authorization", `Bearer ${authorToken}`)
            .field("title", "My gif")
            .attach("image", gifFile, { filename: "test.gif", contentType: "image/gif" });

        assert.equal(res.status, 201);
        assert.equal(res.body.data.title, "My gif");
        assert.equal(res.body.data.imageUrl, FAKE_URL);
        assert.equal(uploadCount, 1);

        gifId = res.body.data.gifId;
    });

    it("rejects a gif with no title", async () => {
        const res = await request(app)
            .post("/api/v1/gifs")
            .set("Authorization", `Bearer ${authorToken}`)
            .attach("image", gifFile, { filename: "test.gif", contentType: "image/gif" });

        assert.equal(res.status, 400);
        assert.equal(res.body.error, "title is required");
    });

    it("rejects a request with no image", async () => {
        const res = await request(app)
            .post("/api/v1/gifs")
            .set("Authorization", `Bearer ${authorToken}`)
            .field("title", "My gif");

        assert.equal(res.status, 400);
        assert.equal(res.body.error, "image is required");
    });

    it("rejects a file that is not a gif", async () => {
        const res = await request(app)
            .post("/api/v1/gifs")
            .set("Authorization", `Bearer ${authorToken}`)
            .field("title", "My gif")
            .attach("image", Buffer.from("png"), {
                filename: "test.png",
                contentType: "image/png",
            });

        assert.equal(res.status, 400);
        assert.equal(res.body.error, "Only gif files are allowed");
    });

    it("lets another user comment on it", async () => {
        const res = await request(app)
            .post(`/api/v1/gifs/${gifId}/comment`)
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ comment: "Funny gif" });

        assert.equal(res.status, 201);
        assert.equal(res.body.data.comment, "Funny gif");
        assert.equal(res.body.data.gifTitle, "My gif");
    });

    it("rejects an empty comment", async () => {
        const res = await request(app)
            .post(`/api/v1/gifs/${gifId}/comment`)
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ comment: " " });

        assert.equal(res.status, 400);
        assert.equal(res.body.status, "error");
    });

    it("shows the gif with its comment", async () => {
        const res = await request(app)
            .get(`/api/v1/gifs/${gifId}`)
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 200);
        assert.equal(res.body.data.id, gifId);
        assert.equal(res.body.data.url, FAKE_URL);
        assert.equal(res.body.data.comments.length, 1);
        assert.equal(res.body.data.comments[0].comment, "Funny gif");
        assert.equal(res.body.data.comments[0].authorId, otherId);
    });

    it("stops another user from deleting it", async () => {
        const res = await request(app)
            .delete(`/api/v1/gifs/${gifId}`)
            .set("Authorization", `Bearer ${otherToken}`);

        assert.equal(res.status, 403);
        assert.equal(res.body.status, "error");
    });

    it("lets the author delete it", async () => {
        const res = await request(app)
            .delete(`/api/v1/gifs/${gifId}`)
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 200);
        assert.equal(res.body.status, "success");
        assert.ok(deletedImages.includes("teamwork/fake"));
    });

    it("returns 404 once it is deleted", async () => {
        const res = await request(app)
            .get(`/api/v1/gifs/${gifId}`)
            .set("Authorization", `Bearer ${authorToken}`);

        assert.equal(res.status, 404);
        assert.equal(res.body.status, "error");
    });
});
