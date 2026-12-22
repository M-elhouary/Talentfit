import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { privateNoStore } from "../../middleware/private-no-store.js";
import { getPublicTalentProfileController } from "./public-profile.controller.js";

export const publicTalentProfileRouter = Router();

publicTalentProfileRouter.use(requireAuth);
publicTalentProfileRouter.use(privateNoStore);

publicTalentProfileRouter.get("/profiles/:userId", getPublicTalentProfileController);
