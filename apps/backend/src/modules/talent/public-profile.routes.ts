import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import { getPublicTalentProfileController } from "./public-profile.controller.js";

export const publicTalentProfileRouter = Router();

publicTalentProfileRouter.use(requireRole("TALENT"));
publicTalentProfileRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

publicTalentProfileRouter.get("/profiles/:userId", getPublicTalentProfileController);
