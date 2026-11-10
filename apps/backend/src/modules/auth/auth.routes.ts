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

authRouter.post("/register/talent", registerTalent);

export { authRouter };
