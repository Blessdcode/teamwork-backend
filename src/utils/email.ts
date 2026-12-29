import nodemailer from "nodemailer";
import { ENV } from "../config/env.config.ts";

export const mailer = nodemailer.createTransport({
    host: ENV.SMTP_HOST,
    port: Number(ENV.SMTP_PORT),
    auth: { user: ENV.SMTP_USER, pass: ENV.SMTP_PASSWORD },
});

export const sendEmail = async (to: string, subject: string, text: string): Promise<void> => {
    await mailer.sendMail({ from: ENV.EMAIL_FROM, to, subject, text });
};
