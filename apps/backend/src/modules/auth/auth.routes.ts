import { Router } from "express";
import type { RequestHandler } from "express";

const authRouter = Router();

const registerTalent: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Talent registration is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

const registerCompany: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Company registration is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

const login: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Sign-in is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

const logout: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Sign-out is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

const getSession: RequestHandler = (_req, res) => {
  res.status(501).json({
    error: {
      code: "NOT_IMPLEMENTED",
      message: "Session checking is not implemented yet.",
      requestId: res.locals.requestId,
    },
  });
};

authRouter.post("/register/talent", registerTalent);
authRouter.post("/register/company", registerCompany);
authRouter.post("/login", login);
authRouter.post("/logout", logout);
authRouter.get("/session", getSession);

export { authRouter };
