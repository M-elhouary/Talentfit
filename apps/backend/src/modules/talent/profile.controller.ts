import type { RequestHandler } from "express";
import { parseTalentProfileUpdateBody } from "./profile.schemas.js";
import {
  getTalentProfile,
  TalentProfileNotFoundError,
  updateTalentProfile,
} from "./profile.service.js";
import { getAuthenticatedUserId, respondError } from "../../shared/http.js";

export const getTalentProfileController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getTalentProfile(getAuthenticatedUserId(req, "Talent profile")));
  } catch (error) {
    if (error instanceof TalentProfileNotFoundError) {
      respondError(res, 404, "PROFILE_NOT_FOUND", "Talent profile was not found.");
      return;
    }
    next(error);
  }
};

export const updateTalentProfileController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseTalentProfileUpdateBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    res.json(await updateTalentProfile(getAuthenticatedUserId(req, "Talent profile"), parsedBody.data));
  } catch (error) {
    if (error instanceof TalentProfileNotFoundError) {
      respondError(res, 404, "PROFILE_NOT_FOUND", "Talent profile was not found.");
      return;
    }
    next(error);
  }
};
