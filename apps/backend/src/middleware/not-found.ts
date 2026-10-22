import type { RequestHandler } from "express";

export const notFoundMiddleware: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "the requested resource was not found.",
      requestId: res.locals.requestId,
    },
  });
};
