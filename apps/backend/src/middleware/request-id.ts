import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export const requestIdMiddleware: RequestHandler = (req, res, next) => {
  res.locals.requestId = randomUUID();
  res.setHeader("X-Request-Id", res.locals.requestId);
  if (!req.path.startsWith("/health/")) {
    const started = performance.now();
    res.once("finish", () => {
      const statusCode = res.statusCode;
      console.log(JSON.stringify({
        requestId: res.locals.requestId,
        method: req.method,
        statusCode,
        durationMs: Math.round(performance.now() - started),
        level: statusCode >= 500 ? "ERROR" : statusCode >= 400 ? "WARN" : "INFO",
      }));
    });
  }
  next();
};
