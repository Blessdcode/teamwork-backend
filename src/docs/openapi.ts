import { ENV } from "../config/env.config.ts";

type Fields = Record<string, unknown>;

const text = (example: string) => ({ type: "string", example });
const number = (example: number) => ({ type: "integer", example });

const body = (properties: Fields, required = Object.keys(properties)) => ({
    required: true,
    content: { "application/json": { schema: { type: "object", properties, required } } },
});

const errorTexts: Record<number, string> = {
    400: "Something in the request is missing or not valid",
    401: "Not signed in, or the token is not valid",
    403: "Signed in, but not allowed to do this",
    404: "Not found",
    409: "Conflicts with something that already exists",
    413: "The file is larger than 5 MB",
};

const responses = (success: number, description: string, errors: number[]) => ({
    [success]: { description },
    ...Object.fromEntries(
        errors.map((code) => [
            code,
            {
                description: errorTexts[code],
                content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
            },
        ])
    ),
});

const idParam = (name: string) => ({
    name,
    in: "path",
    required: true,
    schema: { type: "integer" },
});

// An empty list means the endpoint does not need a token.
const isPublic = { security: [] };

const password = "Ada@12345";
const comment = body({ comment: text("Nice post!") });
const articleBody = {
    title: text("My first article"),
    article: text("The text of the article"),
    tag: text("news"),
};

export const openapi = {
    openapi: "3.0.3",
    info: {
        title: "Teamwork API",
        version: "1.0.0",
        description:
            "An internal social network where employees share articles and gifs.\n\n" +
            "**To try it:** send `POST /auth/signin`, copy the `token` from the reply, " +
            "click **Authorize** and paste it. Access tokens last 15 minutes by default.\n\n" +
            'Successful replies look like `{ "status": "success", "data": ... }` ' +
            'and errors look like `{ "status": "error", "error": "message" }`.',
    },
    servers: [{ url: ENV.BASE_PATH }],
    security: [{ bearerAuth: [] }],
    components: {
        securitySchemes: {
            bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        },
        schemas: {
            Error: {
                type: "object",
                properties: { status: text("error"), error: text("What went wrong") },
            },
        },
    },
    paths: {
        "/health": {
            get: {
                tags: ["Health"],
                summary: "Check that the API and database are running",
                ...isPublic,
                responses: responses(200, "Running", []),
            },
        },
        "/auth/signin": {
            post: {
                tags: ["Auth"],
                summary: "Sign in",
                description: "Replies 403 until the email is verified.",
                ...isPublic,
                requestBody: body({ email: text("ada@example.com"), password: text(password) }),
                responses: responses(200, "token, refreshToken and userId", [400, 401, 403]),
            },
        },
        "/auth/create-user": {
            post: {
                tags: ["Auth"],
                summary: "Create an employee account (admin only)",
                description: "Also emails the new user a code to verify their email.",
                requestBody: body(
                    {
                        firstName: text("Ada"),
                        lastName: text("Obi"),
                        email: text("ada@example.com"),
                        password: text(password),
                        jobRole: text("Designer"),
                        department: text("Product"),
                        gender: text("Female"),
                        address: text("Lagos"),
                    },
                    ["firstName", "lastName", "email", "password", "jobRole", "department"]
                ),
                responses: responses(201, "message, token and userId", [400, 401, 403, 409]),
            },
        },
        "/auth/refresh": {
            post: {
                tags: ["Auth"],
                summary: "Swap a refresh token for new tokens",
                description: "Each refresh token works once and lasts 7 days.",
                ...isPublic,
                requestBody: body({ refreshToken: text("...") }),
                responses: responses(200, "token and refreshToken", [400, 401]),
            },
        },
        "/auth/logout": {
            post: {
                tags: ["Auth"],
                summary: "Log out by cancelling a refresh token",
                ...isPublic,
                requestBody: body({ refreshToken: text("...") }),
                responses: responses(200, "Logged out", [400]),
            },
        },
        "/auth/change-password": {
            patch: {
                tags: ["Auth"],
                summary: "Change your password",
                description: "Cancels all of your refresh tokens.",
                requestBody: body({
                    currentPassword: text(password),
                    newPassword: text("Fresh@1234"),
                }),
                responses: responses(200, "Password changed", [400, 401]),
            },
        },
        "/auth/forgot-password": {
            post: {
                tags: ["Auth"],
                summary: "Email a code to reset a password",
                description: "The reply is the same whether or not the email has an account.",
                ...isPublic,
                requestBody: body({ email: text("ada@example.com") }),
                responses: responses(200, "Sent, if the account exists", [400]),
            },
        },
        "/auth/reset-password": {
            post: {
                tags: ["Auth"],
                summary: "Set a new password with the emailed code",
                description:
                    "The code works once and lasts 10 minutes. After 5 wrong tries, ask for a new one.",
                ...isPublic,
                requestBody: body({
                    email: text("ada@example.com"),
                    code: text("123456"),
                    newPassword: text("Fresh@1234"),
                }),
                responses: responses(200, "Password reset", [400]),
            },
        },
        "/auth/verify-email": {
            post: {
                tags: ["Auth"],
                summary: "Verify an email with the emailed code",
                description:
                    "The code works once and lasts 24 hours. After 5 wrong tries, ask for a new one.",
                ...isPublic,
                requestBody: body({ email: text("ada@example.com"), code: text("123456") }),
                responses: responses(200, "Email verified", [400]),
            },
        },
        "/auth/resend-verification": {
            post: {
                tags: ["Auth"],
                summary: "Email a new verification code",
                description: "The reply is the same whether or not the email needs verifying.",
                ...isPublic,
                requestBody: body({ email: text("ada@example.com") }),
                responses: responses(200, "Sent, if the email needs verifying", [400]),
            },
        },
        "/articles": {
            get: {
                tags: ["Articles"],
                summary: "View all articles with a tag",
                parameters: [
                    {
                        name: "tag",
                        in: "query",
                        required: true,
                        schema: { type: "string" },
                        example: "news",
                    },
                ],
                responses: responses(200, "A list of articles, newest first", [400, 401]),
            },
            post: {
                tags: ["Articles"],
                summary: "Create an article",
                requestBody: body(articleBody, ["title", "article"]),
                responses: responses(
                    201,
                    "message, articleId, createdOn, title, article and tag",
                    [400, 401]
                ),
            },
        },
        "/articles/{articleId}": {
            parameters: [idParam("articleId")],
            get: {
                tags: ["Articles"],
                summary: "View an article and its comments",
                responses: responses(
                    200,
                    "id, createdOn, title, article, tag and comments",
                    [400, 401, 404]
                ),
            },
            patch: {
                tags: ["Articles"],
                summary: "Edit your article",
                description: "Send only the fields you want to change. An empty tag removes it.",
                requestBody: body(articleBody, []),
                responses: responses(200, "message, title, article and tag", [400, 401, 403, 404]),
            },
            delete: {
                tags: ["Articles"],
                summary: "Delete your article and its comments",
                responses: responses(200, "Article deleted", [400, 401, 403, 404]),
            },
        },
        "/articles/{articleId}/comment": {
            parameters: [idParam("articleId")],
            post: {
                tags: ["Articles"],
                summary: "Comment on an article",
                requestBody: comment,
                responses: responses(
                    201,
                    "message, createdOn, articleTitle, article and comment",
                    [400, 401, 404]
                ),
            },
        },
        "/gifs": {
            post: {
                tags: ["Gifs"],
                summary: "Upload a gif of up to 5 MB",
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                properties: {
                                    title: text("Happy Friday"),
                                    image: { type: "string", format: "binary" },
                                },
                                required: ["title", "image"],
                            },
                        },
                    },
                },
                responses: responses(
                    201,
                    "gifId, message, createdOn, title and imageUrl",
                    [400, 401, 413]
                ),
            },
        },
        "/gifs/{gifId}": {
            parameters: [idParam("gifId")],
            get: {
                tags: ["Gifs"],
                summary: "View a gif and its comments",
                responses: responses(
                    200,
                    "id, createdOn, title, url and comments",
                    [400, 401, 404]
                ),
            },
            delete: {
                tags: ["Gifs"],
                summary: "Delete your gif and its comments",
                responses: responses(200, "Gif deleted", [400, 401, 403, 404]),
            },
        },
        "/gifs/{gifId}/comment": {
            parameters: [idParam("gifId")],
            post: {
                tags: ["Gifs"],
                summary: "Comment on a gif",
                requestBody: comment,
                responses: responses(
                    201,
                    "message, createdOn, gifTitle and comment",
                    [400, 401, 404]
                ),
            },
        },
        "/feed": {
            get: {
                tags: ["Feed"],
                summary: "View all articles and gifs, newest first",
                responses: responses(200, "A list of articles and gifs", [401]),
            },
        },
        "/flags": {
            post: {
                tags: ["Flags"],
                summary: "Flag an article, gif or comment as inappropriate",
                requestBody: body({
                    type: { type: "string", enum: ["article", "gif", "comment"] },
                    id: number(1),
                    reason: text("This is offensive"),
                }),
                responses: responses(201, "message, flagId and createdOn", [400, 401, 404, 409]),
            },
            get: {
                tags: ["Flags"],
                summary: "View everything that was flagged (admin only)",
                responses: responses(200, "A list of flags, newest first", [401, 403]),
            },
        },
        "/flags/{type}/{id}": {
            parameters: [
                {
                    name: "type",
                    in: "path",
                    required: true,
                    schema: { type: "string", enum: ["article", "gif", "comment"] },
                },
                idParam("id"),
            ],
            delete: {
                tags: ["Flags"],
                summary: "Delete a flagged article, gif or comment (admin only)",
                responses: responses(200, "Deleted", [400, 401, 403, 404]),
            },
        },
    },
};
