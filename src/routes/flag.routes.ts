import { Router } from "express";
import { createFlag, deleteFlagged, getFlags } from "../controller/flag.controllers.ts";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware.ts";

const router = Router();

router.post("/", requireAuth, createFlag);
router.get("/", requireAuth, requireAdmin, getFlags);
router.delete("/:type/:id", requireAuth, requireAdmin, deleteFlagged);

export default router;
