import type { RequestHandler } from "express";
import { parseTalentProfileUpdateBody } from "./profile.schemas.js";
import {
  getTalentProfile,
  TalentProfileNotFoundError,
  updateTalentProfile,
} from "./profile.service.js";

function respondProfileNotFound(res: Parameters<RequestHandler>[1]): void {
  res.status(404).json({
    error: {
      code: "PROFILE_NOT_FOUND",
      message: "Talent profile was not found.",
      requestId: res.locals.requestId,
    },
  });
}

export const getTalentProfileController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Talent profile requires an authenticated user."));
    return;
  }

  try {
    res.json(await getTalentProfile(req.user.id));
  } catch (error) {
    if (error instanceof TalentProfileNotFoundError) {
      respondProfileNotFound(res);
      return;
    }
    next(error);
  }
};

export const updateTalentProfileController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Talent profile requires an authenticated user."));
    return;
  }

  const parsedBody = parseTalentProfileUpdateBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }

  try {
    res.json(await updateTalentProfile(req.user.id, parsedBody.data));
  } catch (error) {
    if (error instanceof TalentProfileNotFoundError) {
      respondProfileNotFound(res);
      return;
    }
    next(error);
  }
};
