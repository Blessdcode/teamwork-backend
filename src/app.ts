import express from "express";
import { ENV } from "./config/env.config.ts";
import routes from "./routes/index.ts";
import { errorHandler, notFound } from "./middlewares/error.middleware.ts";
import { requireAdmin, requireAuth } from "./middlewares/auth.middleware.ts";
import router from "./routes/index.ts";

const app = express();

app.use(express.json());
app.use(express.urlencoded());

app.use(ENV.BASE_PATH, routes);

router.get("/test-admin", requireAuth, requireAdmin, (req, res) => {
    res.json({ status: "success", data: req.user });
});

app.use(notFound);
app.use(errorHandler);

export default app;
