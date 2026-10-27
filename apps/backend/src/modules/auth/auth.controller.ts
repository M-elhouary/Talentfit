import type { RequestHandler } from "express";

export const signUp: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Sign-up is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};
