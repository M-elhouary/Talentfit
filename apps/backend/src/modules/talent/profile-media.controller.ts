import type { RequestHandler } from "express";
import { parsePublicProfileUserId } from "./public-profile.schemas.js";
import {
  deleteTalentAvatar,
  deleteTalentResume,
  getTalentAvatar,
  getTalentResume,
  ProfileMediaForbiddenError,
  ProfileMediaNotFoundError,
  ProfileMediaValidationError,
  uploadTalentAvatar,
  uploadTalentResume,
} from "./profile-media.service.js";
import { getAuthenticatedUserId, respondError } from "../../shared/http.js";

function respondMediaError(error: unknown, res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]): void {
  if (error instanceof ProfileMediaNotFoundError) {
    respondError(res, 404, "PROFILE_MEDIA_NOT_FOUND", "Profile media was not found.");
    return;
  }
  if (error instanceof ProfileMediaForbiddenError) {
    respondError(res, 403, "FORBIDDEN", "You are not authorized to access this resource.");
    return;
  }
  if (error instanceof ProfileMediaValidationError) {
    respondError(res, 422, "VALIDATION_ERROR", error.message, [{ field: "file", message: error.message }]);
    return;
  }
  next(error);
}

function getUploadedFile(
  req: Parameters<RequestHandler>[0],
  res: Parameters<RequestHandler>[1],
): Express.Multer.File | null {
  if (req.file) return req.file;
  respondError(
    res,
    422,
    "VALIDATION_ERROR",
    "A file is required in the multipart file field.",
    [{ field: "file", message: "is required" }],
  );
  return null;
}

function parseProfileId(
  value: unknown,
  res: Parameters<RequestHandler>[1],
): string | null {
  const parsed = parsePublicProfileUserId(value);
  if (parsed.success) return parsed.userId;
  respondError(res, 422, "VALIDATION_ERROR", "User ID is invalid.", parsed.details);
  return null;
}

export const uploadTalentAvatarController: RequestHandler = async (req, res, next) => {
  const file = getUploadedFile(req, res);
  if (!file) return;

  try {
    res.json(await uploadTalentAvatar(getAuthenticatedUserId(req, "Avatar upload"), file));
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const deleteTalentAvatarController: RequestHandler = async (req, res, next) => {
  try {
    await deleteTalentAvatar(getAuthenticatedUserId(req, "Avatar removal"));
    res.status(204).end();
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const getTalentAvatarController: RequestHandler = async (req, res, next) => {
  const userId = parseProfileId(req.params.userId, res);
  if (!userId) return;

  try {
    const avatar = await getTalentAvatar(userId);
    res.set({
      "Content-Type": avatar.contentType,
      "X-Content-Type-Options": "nosniff",
    }).send(avatar.buffer);
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const uploadTalentResumeController: RequestHandler = async (req, res, next) => {
  const file = getUploadedFile(req, res);
  if (!file) return;

  try {
    res.json(await uploadTalentResume(getAuthenticatedUserId(req, "Resume upload"), file));
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const deleteTalentResumeController: RequestHandler = async (req, res, next) => {
  try {
    await deleteTalentResume(getAuthenticatedUserId(req, "Resume removal"));
    res.status(204).end();
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const getTalentResumeController: RequestHandler = async (req, res, next) => {
  const profileUserId = parseProfileId(req.params.userId, res);
  if (!profileUserId) return;

  try {
    const userId = getAuthenticatedUserId(req, "Resume download");
    const resume = await getTalentResume(profileUserId, { id: userId });
    res.set({
      "Content-Type": resume.contentType,
      "Content-Disposition": 'attachment; filename="resume.pdf"',
      "X-Content-Type-Options": "nosniff",
    }).send(resume.buffer);
  } catch (error) {
    respondMediaError(error, res, next);
  }
};
