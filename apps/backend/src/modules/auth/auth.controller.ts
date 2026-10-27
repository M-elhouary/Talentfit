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

export const signIn: RequestHandler = (req, res) => {
  // Authenticate an existing user
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Sign-in is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};