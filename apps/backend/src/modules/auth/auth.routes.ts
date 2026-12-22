import { Router } from "express";
import { authRateLimit } from "../../middleware/auth-rate-limit.js";
import { requireAuth } from "../../middleware/auth.js";
import {
  deactivateAccountController,
  confirmEmailChangeController,
  deleteAccountController,
  forgotPasswordController,
  googleOAuthCallbackController,
  googleOAuthStartController,
  loginController,
  logoutController,
  requestEmailChangeController,
  registerTalentController,
  resetPasswordController,
  verifyEmailController,
} from "./auth.controller.js";
import { getSessionController } from "./session.controller.js";

const authRouter = Router();

authRouter.post("/register/talent", authRateLimit, registerTalentController);
authRouter.post("/forgot-password", authRateLimit, forgotPasswordController);
authRouter.post("/reset-password", authRateLimit, resetPasswordController);
authRouter.post("/verify-email", authRateLimit, verifyEmailController);
authRouter.post("/email/change", authRateLimit, requireAuth, requestEmailChangeController);
authRouter.post("/email/change/verify", authRateLimit, confirmEmailChangeController);
authRouter.post("/login", authRateLimit, loginController);
authRouter.get("/google", authRateLimit, googleOAuthStartController);
authRouter.get("/google/callback", authRateLimit, googleOAuthCallbackController);
authRouter.post("/logout", logoutController);
authRouter.delete("/account", requireAuth, deleteAccountController);
authRouter.patch("/account/deactivate", requireAuth, deactivateAccountController);
authRouter.get("/session", getSessionController);

export { authRouter };
