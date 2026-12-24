import express from "express";
import { ENV } from "./config/env.config.ts";
import routes from "./routes/index.ts";
import { errorHandler, notFound } from "./middlewares/error.middleware.ts";

const app = express();

app.use(express.json());
app.use(express.urlencoded());

app.use(ENV.BASE_PATH, routes);
;

app.use(notFound);
app.use(errorHandler);

export default app;
