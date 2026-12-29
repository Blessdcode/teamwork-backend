import { Router } from "express";
import {
    changePassword,
    createUser,
    logout,
    refresh,
    signin,
} from "../controller/auth.controllers.ts";
import {
    forgotPassword,
    resendVerification,
    resetPassword,
    verifyEmail,
} from "../controller/account.controllers.ts";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/signin", signin);
router.post("/create-user", requireAuth, requireAdmin, createUser);
router.patch("/change-password", requireAuth, changePassword);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", requireAuth, resendVerification);

export default router;
