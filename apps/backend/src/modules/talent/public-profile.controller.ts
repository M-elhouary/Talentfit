import type { RequestHandler } from "express";
import { parsePublicProfileUserId } from "./public-profile.schemas.js";
import {
  getPublicTalentProfile,
  PublicTalentProfileNotFoundError,
} from "./public-profile.service.js";
import { getAuthenticatedUserId, respondError } from "../../shared/http.js";

export const getPublicTalentProfileController: RequestHandler = async (req, res, next) => {
  const viewerUserId = getAuthenticatedUserId(req, "Public talent profiles");

  const parsedUserId = parsePublicProfileUserId(req.params.userId);
  if (!parsedUserId.success) {
    respondError(res, 422, "VALIDATION_ERROR", "User ID is invalid.", parsedUserId.details);
    return;
  }

  try {
    res.json(await getPublicTalentProfile(parsedUserId.userId, viewerUserId));
  } catch (error) {
    if (error instanceof PublicTalentProfileNotFoundError) {
      respondError(res, 404, "TALENT_PROFILE_NOT_FOUND", error.message);
      return;
    }
    next(error);
  }
};
