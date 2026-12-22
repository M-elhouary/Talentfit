import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { privateNoStore } from "../../middleware/private-no-store.js";
import {
  deleteTalentAvatarController,
  deleteTalentResumeController,
  getTalentAvatarController,
  getTalentResumeController,
  uploadTalentAvatarController,
  uploadTalentResumeController,
} from "./profile-media.controller.js";
import { getTalentProfileController, updateTalentProfileController } from "./profile.controller.js";
import { uploadProfileFile } from "./profile-media.upload.js";

export const talentProfileRouter = Router();

const profileRoute = talentProfileRouter.route("/profile");

profileRoute.all(requireAuth, privateNoStore);
profileRoute.get(getTalentProfileController);
profileRoute.put(updateTalentProfileController);

talentProfileRouter.post(
  "/profile/avatar",
  requireAuth,
  privateNoStore,
  uploadProfileFile,
  uploadTalentAvatarController,
);
talentProfileRouter.delete("/profile/avatar", requireAuth, privateNoStore, deleteTalentAvatarController);
talentProfileRouter.post(
  "/profile/resume",
  requireAuth,
  privateNoStore,
  uploadProfileFile,
  uploadTalentResumeController,
);
talentProfileRouter.delete("/profile/resume", requireAuth, privateNoStore, deleteTalentResumeController);

talentProfileRouter.get("/profiles/:userId/avatar", requireAuth, privateNoStore, getTalentAvatarController);
talentProfileRouter.get("/profiles/:userId/resume", requireAuth, privateNoStore, getTalentResumeController);
