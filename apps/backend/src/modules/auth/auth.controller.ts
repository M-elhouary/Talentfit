import type { RequestHandler } from "express";

export const registerTalentController: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Talent registration is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

export const registerCompanyController: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Company registration is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

export const loginController: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Sign-in is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

export const logoutController: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Sign-out is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

export const getSessionController: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Session checking is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};
