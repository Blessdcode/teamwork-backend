import type { RequestHandler } from "express";
import createError from "http-errors";
import { HTTPSTATUS } from "../config/http.config.ts";
import { pool } from "../db/pool.ts";
import { parseId } from "../utils/parse-id.ts";
import { deleteCloudinary } from "../utils/cloudinary.ts";

// The names come from this list, never from the request, so they are safe to put in the SQL.
const targets = new Map([
    ["article", { table: "articles", column: "article_id" }],
    ["gif", { table: "gifs", column: "gif_id" }],
    ["comment", { table: "comments", column: "comment_id" }],
]);

const getTarget = (type: unknown) => {
    const target = targets.get(String(type));

    if (!target) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "type must be article, gif or comment");
    }
    return target;
};

export const createFlag: RequestHandler = async (req, res) => {
    const { type, id, reason } = req.body ?? {};
    const { table, column } = getTarget(type);
    const targetId = parseId(id, type);

    if (typeof reason !== "string" || reason.trim() === "") {
        throw createError(HTTPSTATUS.BAD_REQUEST, "reason is required");
    }
    if (reason.length > 500) {
        throw createError(HTTPSTATUS.BAD_REQUEST, "reason must be 500 characters or less");
    }

    const found = await pool.query(`SELECT id FROM ${table} WHERE id = $1`, [targetId]);

    if (!found.rows[0]) {
        throw createError(HTTPSTATUS.NOT_FOUND, `This ${type} was not found`);
    }

    const result = await pool.query(
        `INSERT INTO flags (reason, user_id, ${column})
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING
         RETURNING id, created_on`,
        [reason, req.user!.userId, targetId]
    );
    const flag = result.rows[0];

    if (!flag) {
        throw createError(HTTPSTATUS.CONFLICT, `You have already flagged this ${type}`);
    }

    res.status(HTTPSTATUS.CREATED).json({
        status: "success",
        data: { message: "Successfully flagged", flagId: flag.id, createdOn: flag.created_on },
    });
};

export const getFlags: RequestHandler = async (_req, res) => {
    const result = await pool.query(`
        SELECT flags.id, flags.reason, flags.user_id, flags.created_on,
               CASE
                   WHEN flags.article_id IS NOT NULL THEN 'article'
                   WHEN flags.gif_id IS NOT NULL THEN 'gif'
                   ELSE 'comment'
               END AS type,
               COALESCE(flags.article_id, flags.gif_id, flags.comment_id) AS target_id,
               COALESCE(articles.title, gifs.title, comments.comment) AS content
        FROM flags
        LEFT JOIN articles ON articles.id = flags.article_id
        LEFT JOIN gifs ON gifs.id = flags.gif_id
        LEFT JOIN comments ON comments.id = flags.comment_id
        ORDER BY flags.created_on DESC
    `);

    const flags = result.rows.map((row) => ({
        flagId: row.id,
        type: row.type,
        id: row.target_id,
        content: row.content,
        reason: row.reason,
        flaggedBy: row.user_id,
        createdOn: row.created_on,
    }));

    res.json({ status: "success", data: flags });
};

export const deleteFlagged: RequestHandler = async (req, res) => {
    const { type } = req.params;
    const { table, column } = getTarget(type);
    const targetId = parseId(req.params.id, String(type));

    // Admins can only delete something that a person has flagged.
    const result = await pool.query(
        `DELETE FROM ${table}
         WHERE id = $1 AND EXISTS (SELECT 1 FROM flags WHERE ${column} = $1)
         RETURNING *`,
        [targetId]
    );

    if (!result.rows[0]) {
        throw createError(HTTPSTATUS.NOT_FOUND, `No flagged ${type} has this id`);
    }

    if (type === "gif") {
        deleteCloudinary(result.rows[0].image_url).catch(console.error);
    }

    res.json({ status: "success", data: { message: `Flagged ${type} successfully deleted` } });
};
