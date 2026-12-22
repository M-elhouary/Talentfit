import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { privateNoStore } from "../../middleware/private-no-store.js";
import { searchTalentDirectoryController } from "./directory.controller.js";

export const talentDirectoryRouter = Router();

talentDirectoryRouter.use(requireAuth);
talentDirectoryRouter.use(privateNoStore);

talentDirectoryRouter.get("/directory", searchTalentDirectoryController);
