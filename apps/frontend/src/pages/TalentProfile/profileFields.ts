import type { ProfileMediaKind } from "../../services/profileApi";
import { isValidName } from "../../services/formValidation";

import { parseAvailability } from "./availability";

export const careerPaths = [
  ["FULLSTACK", "Full stack"], ["BACKEND", "Backend"], ["FRONTEND", "Frontend"],
  ["SECURITY", "Security"], ["DEVOPS", "DevOps"], ["AI", "AI and machine learning"],
];

export const profileLinks = [["github", "GitHub URL"], ["linkedin", "LinkedIn URL"], ["portfolio", "Portfolio URL"]] as const;

const maxFileBytes = 5 * 1024 * 1024;
export const mediaFormats = {
  avatar: {
    label: "Profile picture",
    allowed: "JPEG, PNG or WebP",
    extensions: { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] },
  },
  resume: { label: "Resume", allowed: "PDF", extensions: { "application/pdf": [".pdf"] } },
};

// Builds the file picker's accepted MIME types and extensions.
export function mediaAccept(kind: ProfileMediaKind) {
  const extensions = mediaFormats[kind].extensions;
  return [...Object.keys(extensions), ...Object.values(extensions).flat()].join(",");
}

// Checks file size, MIME type and extension before upload.
export function validateMedia(kind: ProfileMediaKind, file: File) {
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > maxFileBytes) return "File must be no larger than 5 MB.";

  const { allowed, extensions } = mediaFormats[kind];
  const name = file.name.toLowerCase();
  const matchesFormat = Object.entries(extensions).some(([mime, suffixes]) =>
    mime === file.type && suffixes.some((suffix: string) => name.endsWith(suffix)),
  );
  return matchesFormat ? "" : `Choose a ${allowed} file with a matching file extension.`;
}

export type PendingMedia = Partial<Record<ProfileMediaKind, File | null>>;
export type ResumeStatus = "loading" | "present" | "missing" | "error";

// Reads and normalizes the profile form into an API payload.
export function readProfileForm(form: HTMLFormElement) {
  const fields = new FormData(form);
  // Reads and trims one text field from the profile form.
  const text = (name: string) => String(fields.get(name) ?? "").trim();
  const skills = text("skills").split(",").map((skill) => skill.trim()).filter(Boolean);

  return {
    firstName: text("firstName"),
    lastName: text("lastName"),
    careerPath: text("careerPath") || null,
    skills,
    education: text("education"),
    bio: text("bio"),
    title: text("title") || null,
    location: text("location") || null,
    experience: text("experience") || null,
    github: text("github") || null,
    linkedin: text("linkedin") || null,
    portfolio: text("portfolio") || null,
    availability: parseAvailability(text("availability")) || null,
  };
}

// Checks profile names, skills and links before saving them to the API.
export function validateProfileDetails(details: ReturnType<typeof readProfileForm>) {
  if (!isValidName(details.firstName) || !isValidName(details.lastName)) {
    return "Enter a valid first and last name.";
  }
  if (details.skills.length > 20 || details.skills.some((skill) => skill.length > 60)) {
    return "Enter up to 20 skills, with at most 60 characters per skill.";
  }
  for (const [name, label] of profileLinks) {
    const value = details[name];
    if (!value) continue;
    try {
      const url = new URL(value);
      if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password || value.length > 2048) {
        return `${label} must be an HTTP or HTTPS URL without credentials.`;
      }
    } catch {
      return `${label} must be an absolute HTTP or HTTPS URL.`;
    }
  }
  return "";
}
