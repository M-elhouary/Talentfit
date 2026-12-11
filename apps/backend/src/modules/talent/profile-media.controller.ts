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

function respondMediaNotFound(res: Parameters<RequestHandler>[1]): void {
  res.status(404).json({
    error: {
      code: "PROFILE_MEDIA_NOT_FOUND",
      message: "Profile media was not found.",
      requestId: res.locals.requestId,
    },
  });
}

function respondMediaError(error: unknown, res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]): void {
  if (error instanceof ProfileMediaNotFoundError) {
    respondMediaNotFound(res);
    return;
  }
  if (error instanceof ProfileMediaForbiddenError) {
    res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: "You are not authorized to access this resource.",
        requestId: res.locals.requestId,
      },
    });
    return;
  }
  if (error instanceof ProfileMediaValidationError) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: error.message,
        requestId: res.locals.requestId,
        details: [{ field: "file", message: error.message }],
      },
    });
    return;
  }
  next(error);
}

function getUploadedFile(
  req: Parameters<RequestHandler>[0],
  res: Parameters<RequestHandler>[1],
): Express.Multer.File | null {
  if (req.file) return req.file;
  res.status(422).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "A file is required in the multipart file field.",
      requestId: res.locals.requestId,
      details: [{ field: "file", message: "is required" }],
    },
  });
  return null;
}

function parseProfileId(
  value: unknown,
  res: Parameters<RequestHandler>[1],
): string | null {
  const parsed = parsePublicProfileUserId(value);
  if (parsed.success) return parsed.userId;
  res.status(422).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "User ID is invalid.",
      requestId: res.locals.requestId,
      details: parsed.details,
    },
  });
  return null;
}

export const uploadTalentAvatarController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Avatar upload requires an authenticated user."));
    return;
  }
  const file = getUploadedFile(req, res);
  if (!file) return;

  try {
    res.json(await uploadTalentAvatar(req.user.id, file));
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const deleteTalentAvatarController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Avatar removal requires an authenticated user."));
    return;
  }

  try {
    await deleteTalentAvatar(req.user.id);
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
  if (!req.user) {
    next(new Error("Resume upload requires an authenticated user."));
    return;
  }
  const file = getUploadedFile(req, res);
  if (!file) return;

  try {
    res.json(await uploadTalentResume(req.user.id, file));
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const deleteTalentResumeController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Resume removal requires an authenticated user."));
    return;
  }

  try {
    await deleteTalentResume(req.user.id);
    res.status(204).end();
  } catch (error) {
    respondMediaError(error, res, next);
  }
};

export const getTalentResumeController: RequestHandler = async (req, res, next) => {
  if (!req.user) {
    next(new Error("Resume download requires an authenticated user."));
    return;
  }

  const profileUserId = parseProfileId(req.params.userId, res);
  if (!profileUserId) return;

  try {
    const resume = await getTalentResume(profileUserId, req.user);
    res.set({
      "Content-Type": resume.contentType,
      "Content-Disposition": 'attachment; filename="resume.pdf"',
      "X-Content-Type-Options": "nosniff",
    }).send(resume.buffer);
  } catch (error) {
    respondMediaError(error, res, next);
  }
};
