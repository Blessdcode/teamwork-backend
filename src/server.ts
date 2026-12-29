import app from "./app.ts";
import { ENV } from "./config/env.config.ts";

const PORT = Number(ENV.PORT ?? 3000);

app.listen(PORT, (err?: NodeJS.ErrnoException) => {
    if (err) {
        console.error(
            err.code === "EADDRINUSE"
                ? `Port ${PORT} is already in use. Stop the other process or change PORT in .env.`
                : err
        );
        process.exitCode = 1;
        return;
    }
    console.log(`Server is running at ${PORT} on ${ENV.NODE_ENV} mode!!`);
});
