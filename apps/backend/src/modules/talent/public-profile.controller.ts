import type { RequestHandler } from "express";
import { parsePublicProfileUserId } from "./public-profile.schemas.js";
import {
  getPublicTalentProfile,
  PublicTalentProfileNotFoundError,
} from "./public-profile.service.js";

export const getPublicTalentProfileController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Public talent profiles require an authenticated user."));
    return;
  }

  const parsedUserId = parsePublicProfileUserId(req.params.userId);
  if (!parsedUserId.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "User ID is invalid.",
        requestId: res.locals.requestId,
        details: parsedUserId.details,
      },
    });
    return;
  }

  try {
    res.json(await getPublicTalentProfile(parsedUserId.userId));
  } catch (error) {
    if (error instanceof PublicTalentProfileNotFoundError) {
      res.status(404).json({
        error: {
          code: "TALENT_PROFILE_NOT_FOUND",
          message: error.message,
          requestId: res.locals.requestId,
        },
      });
      return;
    }
    next(error);
  }
};
