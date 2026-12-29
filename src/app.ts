import express from "express";
import swaggerUi from "swagger-ui-express";
import cors from "cors";
import { ENV } from "./config/env.config.ts";
import { openapi } from "./docs/openapi.ts";
import routes from "./routes/index.ts";
import { errorHandler, notFound } from "./middlewares/error.middleware.ts";

const app = express();

app.set("trust proxy", Number(ENV.TRUST_PROXY_HOPS));

app.use(cors({ origin: ENV.FRONTEND_ORIGIN }));

app.use(express.json());
app.use(express.urlencoded());

app.get("/", (_req, res) => res.redirect("/docs"));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(ENV.BASE_PATH, routes);
app.use(notFound);
app.use(errorHandler);

export default app;
