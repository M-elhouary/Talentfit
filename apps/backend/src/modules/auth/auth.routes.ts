import { Router } from "express";
import { authRateLimit } from "../../middleware/auth-rate-limit.js";
import {
  getSessionController,
  loginController,
  logoutController,
  registerCompanyController,
  registerTalentController,
} from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/register/talent", authRateLimit, registerTalentController);
authRouter.post("/register/company", authRateLimit, registerCompanyController);
authRouter.post("/login", authRateLimit, loginController);
authRouter.post("/logout", logoutController);
authRouter.get("/session", getSessionController);

export { authRouter };
