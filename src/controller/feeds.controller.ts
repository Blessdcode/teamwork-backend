import type { RequestHandler } from "express";
import { pool } from "../db/pool.ts";

export const getFeed: RequestHandler = async (_req, res) => {
    const result = await pool.query(`
        SELECT 'article' AS type, id, title, article, NULL AS url, author_id, created_on
        FROM articles
        UNION ALL
        SELECT 'gif' AS type, id, title, NULL AS article, image_url AS url, author_id, created_on
        FROM gifs
        ORDER BY created_on DESC
    `);

    const feed = result.rows.map((row) => ({
        type: row.type,
        id: row.id,
        createdOn: row.created_on,
        title: row.title,
        ...(row.type === "gif" ? { url: row.url } : { article: row.article }),
        authorId: row.author_id,
    }));

    res.json({ status: "success", data: feed });
};
