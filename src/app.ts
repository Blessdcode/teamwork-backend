import express from "express";
import swaggerUi from "swagger-ui-express";
import { ENV } from "./config/env.config.ts";
import { openapi } from "./docs/openapi.ts";
import routes from "./routes/index.ts";
import { errorHandler, notFound } from "./middlewares/error.middleware.ts";

const app = express();

app.use(express.json());
app.use(express.urlencoded());

app.get("/", (_req, res) => res.redirect("/docs"));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(ENV.BASE_PATH, routes);
app.use(notFound);
app.use(errorHandler);

export default app;
