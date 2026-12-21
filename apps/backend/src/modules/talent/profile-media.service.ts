import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { areAcceptedFriends } from "../friends/friends.repository.js";
import {
  findTalentAvatar,
  findTalentResume,
  replaceTalentProfileMedia,
} from "./profile.repository.js";
import { talentAvatarUrl } from "./profile.shared.js";

const maxUploadBytes = 5 * 1024 * 1024;
const avatarTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (buffer: Buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff }],
  ["image/png", { extension: "png", signature: (buffer: Buffer) => buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
  ["image/webp", {
    extension: "webp",
    signature: (buffer: Buffer) => buffer.toString("ascii", 0, 4) === "RIFF"
      && buffer.toString("ascii", 8, 12) === "WEBP",
  }],
]);

export type UploadedProfileFile = {
  buffer: Buffer;
  mimetype: string;
  size: number;
};

type StoredMedia = {
  buffer: Buffer;
  contentType: string;
};

export class ProfileMediaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfileMediaValidationError";
  }
}

export class ProfileMediaNotFoundError extends Error {
  constructor() {
    super("Profile media was not found.");
    this.name = "ProfileMediaNotFoundError";
  }
}

export class ProfileMediaForbiddenError extends Error {
  constructor() {
    super("You are not authorized to access this resume.");
    this.name = "ProfileMediaForbiddenError";
  }
}

function mediaDirectory(): string {
  const configuredDirectory = process.env.MEDIA_STORAGE_DIR?.trim();
  return resolve(configuredDirectory || resolve(process.cwd(), "uploads"));
}

function getMediaPath(mediaKey: string): string {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(mediaKey)) {
    throw new Error("Stored profile media key is invalid.");
  }

  const directory = mediaDirectory();
  const mediaPath = resolve(directory, mediaKey);
  const pathFromDirectory = relative(directory, mediaPath);
  if (!pathFromDirectory || pathFromDirectory.startsWith(`..${sep}`) || isAbsolute(pathFromDirectory)) {
    throw new Error("Stored profile media path is outside the configured storage directory.");
  }

  return mediaPath;
}

export function validateProfileFile(file: UploadedProfileFile, kind: "avatar" | "resume"): string {
  if (file.buffer.length === 0 || file.size !== file.buffer.length) {
    throw new ProfileMediaValidationError("The uploaded file is empty or invalid.");
  }
  if (file.size > maxUploadBytes) {
    throw new ProfileMediaValidationError("File must be no larger than 5 MB.");
  }

  if (kind === "resume") {
    if (file.mimetype !== "application/pdf" || file.buffer.toString("ascii", 0, 5) !== "%PDF-") {
      throw new ProfileMediaValidationError("Resume must be a valid PDF file.");
    }
    return "pdf";
  }

  const imageType = avatarTypes.get(file.mimetype);
  if (!imageType || !imageType.signature(file.buffer)) {
    throw new ProfileMediaValidationError("Avatar must be a valid JPEG, PNG, or WebP image.");
  }
  return imageType.extension;
}

export function canDownloadTalentResume(
  profileUserId: string,
  viewer: { id: string },
  isAcceptedFriend: boolean,
): boolean {
  return viewer.id === profileUserId || isAcceptedFriend;
}

async function storeMedia(buffer: Buffer, extension: string): Promise<string> {
  const mediaKey = `${randomUUID()}.${extension}`;
  const directory = mediaDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(getMediaPath(mediaKey), buffer, { flag: "wx", mode: 0o600 });
  return mediaKey;
}

async function removeStoredMedia(mediaKey: string | null): Promise<void> {
  if (!mediaKey) return;

  try {
    await unlink(getMediaPath(mediaKey));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return;
    throw error;
  }
}

export async function removeTalentProfileMediaFiles(
  avatarPath: string | null,
  resumePath: string | null,
): Promise<void> {
  const results = await Promise.allSettled([
    removeStoredMedia(avatarPath),
    removeStoredMedia(resumePath),
  ]);
  const failures = results.flatMap((result) =>
    result.status === "rejected" ? [result.reason] : [],
  );
  if (failures.length > 0) {
    throw new AggregateError(failures, "Failed to remove profile media after account deletion.");
  }
}

async function readStoredMedia(mediaKey: string, contentType: string): Promise<StoredMedia> {
  try {
    return { buffer: await readFile(getMediaPath(mediaKey)), contentType };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new ProfileMediaNotFoundError();
    }
    throw error;
  }
}

async function replaceUploadedMedia(
  userId: string,
  field: "avatarPath" | "resumePath",
  file: UploadedProfileFile,
  kind: "avatar" | "resume",
): Promise<void> {
  const extension = validateProfileFile(file, kind);
  const mediaKey = await storeMedia(file.buffer, extension);
  let replacement;
  try {
    replacement = await replaceTalentProfileMedia(userId, field, mediaKey);
  } catch (error) {
    await removeStoredMedia(mediaKey);
    throw error;
  }

  if (!replacement.found) {
    await removeStoredMedia(mediaKey);
    throw new ProfileMediaNotFoundError();
  }
  if (replacement.previousPath && replacement.previousPath !== mediaKey) {
    await removeStoredMedia(replacement.previousPath);
  }
}

export async function uploadTalentAvatar(userId: string, file: UploadedProfileFile) {
  await replaceUploadedMedia(userId, "avatarPath", file, "avatar");
  return { avatarUrl: talentAvatarUrl(userId) };
}

export async function deleteTalentAvatar(userId: string) {
  const replacement = await replaceTalentProfileMedia(userId, "avatarPath", null);
  if (!replacement.found) throw new ProfileMediaNotFoundError();
  await removeStoredMedia(replacement.previousPath);
}

export async function getTalentAvatar(userId: string): Promise<StoredMedia> {
  const profile = await findTalentAvatar(userId);
  if (!profile?.avatarPath) throw new ProfileMediaNotFoundError();

  const extensionToMimeType: Record<string, string> = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  const extension = profile.avatarPath.split(".").at(-1) ?? "";
  const contentType = extensionToMimeType[extension];
  if (!contentType) throw new Error("Stored avatar media type is invalid.");
  return readStoredMedia(profile.avatarPath, contentType);
}

export async function uploadTalentResume(userId: string, file: UploadedProfileFile) {
  await replaceUploadedMedia(userId, "resumePath", file, "resume");
  return { filename: "resume.pdf", mimeType: "application/pdf", size: file.size };
}

export async function deleteTalentResume(userId: string) {
  const replacement = await replaceTalentProfileMedia(userId, "resumePath", null);
  if (!replacement.found) throw new ProfileMediaNotFoundError();
  await removeStoredMedia(replacement.previousPath);
}

export async function getTalentResume(
  profileUserId: string,
  viewer: { id: string },
): Promise<StoredMedia> {
  const isOwner = viewer.id === profileUserId;
  const isAcceptedFriend = !isOwner
    ? await areAcceptedFriends(viewer.id, profileUserId)
    : false;
  if (!canDownloadTalentResume(profileUserId, viewer, isAcceptedFriend)) {
    throw new ProfileMediaForbiddenError();
  }

  const profile = await findTalentResume(profileUserId);
  if (!profile?.resumePath) throw new ProfileMediaNotFoundError();
  return readStoredMedia(profile.resumePath, "application/pdf");
}
