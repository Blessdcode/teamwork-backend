# Teamwork API

![CI](https://github.com/Blessdcode/teamwork-backend/actions/workflows/ci.yml/badge.svg?branch=develop)
[![Coverage](https://coveralls.io/repos/github/Blessdcode/teamwork-backend/badge.svg?branch=develop)](https://coveralls.io/github/Blessdcode/teamwork-backend?branch=develop)
[![Codacy Badge](https://app.codacy.com/project/badge/Grade/4782bd0495094767a4b2d17b93774579)](https://app.codacy.com/gh/Blessdcode/teamwork-backend/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_grade)

An internal social network where a company's employees can share articles and gifs, and comment on each other's posts.

## Features

- Admins can create employee accounts
- Employees can sign in with a secure token
- Employees can write, edit and delete their own articles
- Employees can upload and delete their own gifs
- Everyone who is signed in can comment on articles and gifs
- A feed shows all articles and gifs, newest first
- New users must verify their email before they can sign in
- Users can change or reset their password
- Articles can have a tag, and you can view every article with that tag
- Anyone can flag a post or comment, and admins can delete flagged ones

## Built with

Node.js 24, TypeScript, Express 5, PostgreSQL, Cloudinary, Nodemailer, Swagger, Mocha

## Setup

You need Node.js 24, PostgreSQL, a Cloudinary account and an SMTP account for emails, such as a free Mailtrap sandbox.

1. Clone the project and install the packages:

    ```bash
    git clone https://github.com/Blessdcode/teamwork-backend.git
    cd teamwork-backend
    npm install
    ```

2. Copy `.env.example` to `.env` and fill in the empty values.

3. Create the database, its tables and the first admin:

    ```bash
    psql -U postgres -c "CREATE DATABASE teamwork;"
    psql -U postgres -d teamwork -f src/db/schema.sql
    npm run seed
    ```

4. Start the server:

    ```bash
    npm run dev
    ```

## Tests

Create the test database:

```bash
psql -U postgres -c "CREATE DATABASE teamwork_test;"
psql -U postgres -d teamwork_test -f src/db/schema.sql
```

Create a file called `.env.test`:

```
NODE_ENV=test
DB_NAME=teamwork_test
```

Then run `npm test`, or `npm run coverage` to see the coverage too.

## API docs

Start the server and open http://localhost:3000/docs to read about every endpoint and try it out.

## Endpoints

All addresses start with `/api/v1`. Endpoints marked "No" don't need a token. The others need this header: `Authorization: Bearer <token>`.

| Method | Address                        | What it does                                  | Token |
| ------ | ------------------------------ | --------------------------------------------- | ----- |
| POST   | `/auth/signin`                 | Sign in                                       | No    |
| POST   | `/auth/create-user`            | Create a user (admin only)                    | Yes   |
| POST   | `/auth/refresh`                | Get new tokens                                | No    |
| POST   | `/auth/logout`                 | Log out                                       | No    |
| PATCH  | `/auth/change-password`        | Change your password                          | Yes   |
| POST   | `/auth/forgot-password`        | Email a 6-digit code to reset a password      | No    |
| POST   | `/auth/reset-password`         | Set a new password with the email and code    | No    |
| POST   | `/auth/verify-email`           | Verify an email with the 6-digit code         | No    |
| POST   | `/auth/resend-verification`    | Email a new verification code                 | No    |
| POST   | `/articles`                    | Create an article                             | Yes   |
| GET    | `/articles?tag=news`           | View all articles with a tag                  | Yes   |
| GET    | `/articles/:articleId`         | View an article and its comments              | Yes   |
| PATCH  | `/articles/:articleId`         | Edit your article                             | Yes   |
| DELETE | `/articles/:articleId`         | Delete your article                           | Yes   |
| POST   | `/articles/:articleId/comment` | Comment on an article                         | Yes   |
| POST   | `/gifs`                        | Upload a gif                                  | Yes   |
| GET    | `/gifs/:gifId`                 | View a gif and its comments                   | Yes   |
| DELETE | `/gifs/:gifId`                 | Delete your gif                               | Yes   |
| POST   | `/gifs/:gifId/comment`         | Comment on a gif                              | Yes   |
| GET    | `/feed`                        | View all articles and gifs                    | Yes   |
| POST   | `/flags`                       | Flag an article, gif or comment               | Yes   |
| GET    | `/flags`                       | View everything flagged (admin only)          | Yes   |
| DELETE | `/flags/:type/:id`             | Delete a flagged post or comment (admin only) | Yes   |
| GET    | `/health`                      | Check that the API is running                 | No    |

**Live API docs:** https://teamwork-backend-t9a6.onrender.com/docs
