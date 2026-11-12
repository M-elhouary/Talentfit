import { Router } from "express";
import {
  getSessionController,
  loginController,
  logoutController,
  registerCompanyController,
  registerTalentController,
} from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/register/talent", registerTalentController);
authRouter.post("/register/company", registerCompanyController);
authRouter.post("/login", loginController);
authRouter.post("/logout", logoutController);
authRouter.get("/session", getSessionController);

export { authRouter };
