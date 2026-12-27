import { Router } from "express";
import {
    changePassword,
    createUser,
    logout,
    refresh,
    signin,
} from "../controller/auth.controllers.ts";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/signin", signin);
router.post("/create-user", requireAuth, requireAdmin, createUser);
router.patch("/change-password", requireAuth, changePassword);
router.post("/refresh", refresh);
router.post("/logout", logout);

export default router;
