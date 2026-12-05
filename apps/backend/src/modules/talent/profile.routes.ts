import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import {
  getTalentProfileController,
  updateTalentProfileController,
} from "./profile.controller.js";

export const talentProfileRouter = Router();

const profileRoute = talentProfileRouter.route("/profile");

profileRoute.all(requireRole("TALENT"), (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

profileRoute.get(getTalentProfileController);
profileRoute.put(updateTalentProfileController);
