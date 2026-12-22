import { areAcceptedFriends } from "../friends/friends.repository.js";
import { canDownloadTalentResume } from "./profile-media.service.js";
import { findPublicTalentProfile } from "./public-profile.repository.js";
import { talentAvatarUrl } from "./profile.shared.js";

type PublicTalentProfileRecord = NonNullable<Awaited<ReturnType<typeof findPublicTalentProfile>>>;

export type ResumeAvailability = "available" | "missing" | "restricted";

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
  resumeStatus: ResumeAvailability;
};

export function getPublicResumeStatus(
  profileUserId: string,
  viewerUserId: string,
  hasResume: boolean,
  isAcceptedFriend: boolean,
): ResumeAvailability {
  if (!canDownloadTalentResume(profileUserId, { id: viewerUserId }, isAcceptedFriend)) {
    return "restricted";
  }
  return hasResume ? "available" : "missing";
}

export class PublicTalentProfileNotFoundError extends Error {
  constructor() {
    super("Talent profile was not found or is unavailable.");
    this.name = "PublicTalentProfileNotFoundError";
  }
}

export function toPublicTalentProfileResponse(
  profile: PublicTalentProfileRecord,
  resumeStatus: ResumeAvailability,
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
    resumeStatus,
  };
}

export async function getPublicTalentProfile(
  userId: string,
  viewerUserId: string,
): Promise<PublicTalentProfileResponse> {
  const profile = await findPublicTalentProfile(userId);
  if (!profile) throw new PublicTalentProfileNotFoundError();

  const isAcceptedFriend = userId !== viewerUserId
    && await areAcceptedFriends(viewerUserId, userId);
  const resumeStatus = getPublicResumeStatus(
    userId,
    viewerUserId,
    profile.resumePath !== null,
    isAcceptedFriend,
  );
  return toPublicTalentProfileResponse(profile, resumeStatus);
}
