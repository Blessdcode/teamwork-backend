# Teamwork API

![CI](https://github.com/Blessdcode/teamwork-backend/actions/workflows/ci.yml/badge.svg?branch=develop)

An internal social network where a company's employees can share articles and gifs, and comment on each other's posts.

## Features

- Admins can create employee accounts
- Employees can sign in with a secure token
- Employees can write, edit and delete their own articles
- Employees can upload and delete their own gifs
- Everyone who is signed in can comment on articles and gifs
- A feed shows all articles and gifs, newest first

## Built with

Node.js 24, TypeScript, Express 5, PostgreSQL, Cloudinary, Mocha

## Setup

You need Node.js 24, PostgreSQL and a Cloudinary account.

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

## Endpoints

All addresses start with `/api/v1`. Every endpoint except sign in needs this header: `Authorization: Bearer <token>`.

| Method | Address                        | What it does                     |
| ------ | ------------------------------ | -------------------------------- |
| POST   | `/auth/signin`                 | Sign in                          |
| POST   | `/auth/create-user`            | Create a user (admin only)       |
| POST   | `/articles`                    | Create an article                |
| GET    | `/articles/:articleId`         | View an article and its comments |
| PATCH  | `/articles/:articleId`         | Edit your article                |
| DELETE | `/articles/:articleId`         | Delete your article              |
| POST   | `/articles/:articleId/comment` | Comment on an article            |
| POST   | `/gifs`                        | Upload a gif                     |
| GET    | `/gifs/:gifId`                 | View a gif and its comments      |
| DELETE | `/gifs/:gifId`                 | Delete your gif                  |
| POST   | `/gifs/:gifId/comment`         | Comment on a gif                 |
| GET    | `/feed`                        | View all articles and gifs       |
| PATCH  | `/auth/change-password`        | Change your password             |
