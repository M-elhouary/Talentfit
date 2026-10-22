import { Router, type RequestHandler } from "express";
import { checkReadiness } from "./health.checks.js";

const healthRouter = Router();

healthRouter.get("/live", (_req, res) => {
  res.status(200).json({ status: "ok", service: "ok" });
});

const readinessHandler: RequestHandler = async (_req, res) => {
  const readiness = await checkReadiness();
  res.status(readiness.status === "ok" ? 200 : 503).json(readiness);
};

healthRouter.get("/ready", readinessHandler);
healthRouter.get("/", readinessHandler);

export { healthRouter };
