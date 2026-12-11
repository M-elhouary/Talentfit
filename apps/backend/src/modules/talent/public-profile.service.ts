import { findPublicTalentProfile } from "./public-profile.repository.js";
import { talentAvatarUrl } from "./profile.shared.js";

type PublicTalentProfileRecord = NonNullable<Awaited<ReturnType<typeof findPublicTalentProfile>>>;

export type PublicTalentProfileResponse = {
  name: string;
  title: string;
  availability: string;
  location: string;
  about: string;
  skills: string[];
  experience: string;
  education: string;
  github?: string;
  linkedin?: string;
  avatarUrl: string | null;
};

export class PublicTalentProfileNotFoundError extends Error {
  constructor() {
    super("Talent profile was not found or is unavailable.");
    this.name = "PublicTalentProfileNotFoundError";
  }
}

export function toPublicTalentProfileResponse(
  profile: PublicTalentProfileRecord,
): PublicTalentProfileResponse {
  const availability = profile.availability === "open"
    ? "Open to Work"
    : profile.availability === "interviewing" ? "Interviewing" : "";

  return {
    name: [profile.firstName.trim(), profile.lastName.trim()].filter(Boolean).join(" "),
    title: profile.professionalTitle?.trim() || "",
    availability,
    location: profile.location?.trim() || "",
    about: profile.bio?.trim() || "",
    skills: profile.skills.map((skill) => skill.trim()).filter(Boolean),
    experience: profile.experience?.trim() || "",
    education: profile.education?.trim() || "",
    ...(profile.githubUrl?.trim() ? { github: profile.githubUrl.trim() } : {}),
    ...(profile.linkedinUrl?.trim() ? { linkedin: profile.linkedinUrl.trim() } : {}),
    avatarUrl: profile.avatarPath ? talentAvatarUrl(profile.userId) : null,
  };
}

export async function getPublicTalentProfile(userId: string): Promise<PublicTalentProfileResponse> {
  const profile = await findPublicTalentProfile(userId);
  if (!profile) throw new PublicTalentProfileNotFoundError();
  return toPublicTalentProfileResponse(profile);
}
