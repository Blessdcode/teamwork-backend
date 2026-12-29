import { getEnv } from "../utils/get-env.ts";

const envConfig = () => ({
    NODE_ENV: getEnv("NODE_ENV", "development"),

    PORT: getEnv("PORT", "3000"),
    BASE_PATH: getEnv("BASE_PATH", "/api/v1"),

    TRUST_PROXY_HOPS: getEnv("TRUST_PROXY_HOPS", "0"),

    JWT_SECRET: getEnv("JWT_SECRET"),
    JWT_EXPIRES_IN: getEnv("JWT_EXPIRES_IN", "15m"),

    CLOUDINARY_CLOUD_NAME: getEnv("CLOUDINARY_CLOUD_NAME"),
    CLOUDINARY_API_KEY: getEnv("CLOUDINARY_API_KEY"),
    CLOUDINARY_API_SECRET: getEnv("CLOUDINARY_API_SECRET"),

    DB_HOST: getEnv("DB_HOST", "localhost"),
    DB_PORT: getEnv("DB_PORT", "5432"),
    DB_NAME: getEnv("DB_NAME"),
    DB_USER: getEnv("DB_USER"),
    DB_PASSWORD: getEnv("DB_PASSWORD"),
    DB_SSL: getEnv("DB_SSL", "false"),

    FRONTEND_ORIGIN: getEnv("FRONTEND_ORIGIN", "http://localhost:5173"),

    SMTP_HOST: getEnv("SMTP_HOST", "sandbox.smtp.mailtrap.io"),
    SMTP_PORT: getEnv("SMTP_PORT", "2525"),
    SMTP_USER: getEnv("SMTP_USER"),
    SMTP_PASSWORD: getEnv("SMTP_PASSWORD"),
    EMAIL_FROM: getEnv("EMAIL_FROM", "Teamwork <no-reply@teamwork.com>"),
});

export const ENV = envConfig();
