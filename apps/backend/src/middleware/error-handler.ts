import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.parse.failed") {
    res.status(400).json({
      error: {
        code: "BAD_REQUEST",
        message: "Request body must be valid JSON.",
        requestId: res.locals.requestId,
      },
    });
    return;
  }

  console.error(JSON.stringify({
    level: "ERROR",
    requestId: res.locals.requestId,
    errorName: error instanceof Error ? error.name : "UnknownError",
  }));

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
      requestId: res.locals.requestId,
    },
  });
};
