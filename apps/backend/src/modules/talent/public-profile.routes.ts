import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { getPublicTalentProfileController } from "./public-profile.controller.js";

export const publicTalentProfileRouter = Router();

publicTalentProfileRouter.use(requireAuth);
publicTalentProfileRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

publicTalentProfileRouter.get("/profiles/:userId", getPublicTalentProfileController);
