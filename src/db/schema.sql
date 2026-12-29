CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(350) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    gender VARCHAR(50),
    job_role VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    address VARCHAR(255) ,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    email_verified_on TIMESTAMPTZ,
    created_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE articles (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    article TEXT NOT NULL,
    tag VARCHAR(50),
    author_id INTEGER NOT NULL REFERENCES users(id),
    created_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE gifs(
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    image_url TEXT NOT NULL,
    author_id INTEGER NOT NULL REFERENCES users(id),
    created_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE comments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    comment TEXT NOT NULL,
    author_id INTEGER NOT NULL REFERENCES users(id),
    article_id INTEGER REFERENCES articles(id) 
        ON DELETE CASCADE,
    gif_id INTEGER REFERENCES gifs(id) 
        ON DELETE CASCADE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (num_nonnulls(article_id, gif_id) = 1)
);

CREATE TABLE refresh_tokens (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE password_resets (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE email_verifications (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_on TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE flags (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reason VARCHAR(500) NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    gif_id INTEGER REFERENCES gifs(id) ON DELETE CASCADE,
    comment_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (num_nonnulls(article_id, gif_id, comment_id) = 1),
    UNIQUE NULLS NOT DISTINCT (user_id, article_id, gif_id, comment_id)
);
