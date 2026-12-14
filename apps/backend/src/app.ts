import express from "express";
import { getTrustedProxyCidrs } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundMiddleware } from "./middleware/not-found.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { apiRouter } from "./routes/index.js";

const app = express();
app.set("trust proxy", getTrustedProxyCidrs());

app.use(requestIdMiddleware);
app.use(express.json({ limit: "1mb" }));

app.use("/health", healthRouter);
app.use("/api", apiRouter);

app.use(notFoundMiddleware);
app.use(errorHandler);

export { app };

