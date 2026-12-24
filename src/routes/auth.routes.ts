import { Router } from "express";
import { signin } from "../controller/auth.controllers.ts";

const router = Router();

router.post("/signin", signin);

export default router;
