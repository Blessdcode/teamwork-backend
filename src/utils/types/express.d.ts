import type { TokenPayload } from "../token.ts";

declare global {
    namespace Express {
        interface Request {
            user?: TokenPayload;
        }
    }
}
