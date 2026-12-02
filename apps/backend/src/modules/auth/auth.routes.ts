import { Router } from "express";
import { authRateLimit } from "../../middleware/auth-rate-limit.js";
import {
  forgotPasswordController,
  getSessionController,
  loginController,
  logoutController,
  registerCompanyController,
  registerTalentController,
  resetPasswordController,
  verifyEmailController,
} from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/register/talent", authRateLimit, registerTalentController);
authRouter.post("/register/company", authRateLimit, registerCompanyController);
authRouter.post("/forgot-password", authRateLimit, forgotPasswordController);
authRouter.post("/reset-password", authRateLimit, resetPasswordController);
authRouter.post("/verify-email", authRateLimit, verifyEmailController);
authRouter.post("/login", authRateLimit, loginController);
authRouter.post("/logout", logoutController);
authRouter.get("/session", getSessionController);

export { authRouter };
