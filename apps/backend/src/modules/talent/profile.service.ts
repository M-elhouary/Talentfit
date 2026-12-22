import {
  findTalentProfileByUserId,
  updateTalentProfileByUserId,
} from "./profile.repository.js";
import type { TalentProfileUpdateData } from "./profile.repository.js";
import type { TalentProfileUpdateInput } from "./profile.schemas.js";
import { talentAvatarUrl } from "./profile.shared.js";

type TalentProfileRecord = NonNullable<Awaited<ReturnType<typeof findTalentProfileByUserId>>>;

export type TalentProfileResponse = {
  firstName: string;
  lastName: string;
  careerPath: TalentProfileRecord["careerPath"];
  skills: string[];
  education: string | null;
  bio: string | null;
  title: string | null;
  location: string | null;
  experience: string | null;
  github: string | null;
  linkedin: string | null;
  portfolio: string | null;
  availability: string | null;
  avatarUrl: string | null;
  resumeStatus: "available" | "missing";
};

export class TalentProfileNotFoundError extends Error {
  constructor() {
    super("Talent profile was not found.");
    this.name = "TalentProfileNotFoundError";
  }
}

export function toTalentProfileResponse(profile: TalentProfileRecord): TalentProfileResponse {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    careerPath: profile.careerPath,
    skills: profile.skills ?? [],
    education: profile.education?.trim() || null,
    bio: profile.bio?.trim() || null,
    title: profile.professionalTitle?.trim() || null,
    location: profile.location?.trim() || null,
    experience: profile.experience?.trim() || null,
    github: profile.githubUrl?.trim() || null,
    linkedin: profile.linkedinUrl?.trim() || null,
    portfolio: profile.portfolioUrl?.trim() || null,
    availability: profile.availability ?? null,
    avatarUrl: profile.avatarPath ? talentAvatarUrl(profile.userId) : null,
    resumeStatus: profile.resumePath ? "available" : "missing",
  };
}

export async function getTalentProfile(userId: string) {
  const profile = await findTalentProfileByUserId(userId);
  if (!profile) throw new TalentProfileNotFoundError();
  return toTalentProfileResponse(profile);
}

export async function updateTalentProfile(userId: string, input: TalentProfileUpdateInput) {
  const profile: TalentProfileUpdateData = {
    firstName: input.firstName,
    lastName: input.lastName,
    careerPath: input.careerPath,
    skills: input.skills,
    education: input.education || null,
    bio: input.bio || null,
  };
  if (input.title !== undefined) profile.professionalTitle = input.title || null;
  if (input.location !== undefined) profile.location = input.location || null;
  if (input.experience !== undefined) profile.experience = input.experience || null;
  if (input.github !== undefined) profile.githubUrl = input.github || null;
  if (input.linkedin !== undefined) profile.linkedinUrl = input.linkedin || null;
  if (input.portfolio !== undefined) profile.portfolioUrl = input.portfolio || null;
  if (input.availability !== undefined) profile.availability = input.availability;

  const updatedProfile = await updateTalentProfileByUserId(userId, profile);

  if (!updatedProfile) throw new TalentProfileNotFoundError();
  return toTalentProfileResponse(updatedProfile);
}
