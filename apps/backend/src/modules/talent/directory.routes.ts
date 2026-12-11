import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import { searchTalentDirectoryController } from "./directory.controller.js";

export const talentDirectoryRouter = Router();

talentDirectoryRouter.use(requireRole("TALENT"));
talentDirectoryRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

talentDirectoryRouter.get("/directory", searchTalentDirectoryController);
