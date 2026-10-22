import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error("Unhandled request error", {
    requestId: res.locals.requestId,
    errorName: error instanceof Error ? error.name : "UnknownError",
  });

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
      requestId: res.locals.requestId,
    },
  });
};
