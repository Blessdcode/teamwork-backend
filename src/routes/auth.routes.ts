import { Router } from "express";
import { createUser, signin } from "../controller/auth.controllers.ts";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/signin", signin);
router.post("/create-user", requireAuth, requireAdmin, createUser);

export default router;
