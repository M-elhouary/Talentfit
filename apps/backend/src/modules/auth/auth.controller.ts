import type { RequestHandler } from "express";
import { parseTalentRegistrationBody } from "./auth.schemas.js";
import { EmailAlreadyRegisteredError, registerTalent } from "./auth.service.js";
import { setSessionCookie } from "./session-cookie.js";

export const registerTalentController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseTalentRegistrationBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }

  try {
    const { user, sessionToken } = await registerTalent(parsedBody.data);
    setSessionCookie(res, sessionToken);
    res.status(201).json({ user });
  } catch (error) {
    if (error instanceof EmailAlreadyRegisteredError) {
      res.status(409).json({
        error: {
          code: "CONFLICT",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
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
