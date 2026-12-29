import jwt, { type SignOptions } from "jsonwebtoken";
import { ENV } from "../config/env.config.ts";

export interface TokenPayload {
    userId: number;
    isAdmin: boolean;
}

export const signToken = (payload: TokenPayload): string =>
    jwt.sign(payload, ENV.JWT_SECRET, {
        expiresIn: ENV.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    });

export const verifyToken = (token: string): TokenPayload =>
    jwt.verify(token, ENV.JWT_SECRET) as TokenPayload;
