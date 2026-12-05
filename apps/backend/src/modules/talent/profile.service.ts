import {
  findTalentProfileByUserId,
  updateTalentProfileByUserId,
} from "./profile.repository.js";
import type { TalentProfileUpdateInput } from "./profile.schemas.js";
import { missingProfileFields } from "./profile.shared.js";

type TalentProfileRecord = NonNullable<Awaited<ReturnType<typeof findTalentProfileByUserId>>>;

export type TalentProfileResponse = {
  firstName: string;
  lastName: string;
  careerPath: TalentProfileRecord["careerPath"];
  skills: string[];
  education: string | null;
  bio: string | null;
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
  };
}

export async function getTalentProfile(userId: string) {
  const profile = await findTalentProfileByUserId(userId);
  if (!profile) throw new TalentProfileNotFoundError();
  return toTalentProfileResponse(profile);
}

export async function updateTalentProfile(userId: string, input: TalentProfileUpdateInput) {
  const profile = {
    firstName: input.firstName,
    lastName: input.lastName,
    careerPath: input.careerPath,
    skills: input.skills,
    education: input.education || null,
    bio: input.bio || null,
  };
  const updatedProfile = await updateTalentProfileByUserId(userId, {
    ...profile,
    isComplete: missingProfileFields(profile).missing.length === 0,
  });

  if (!updatedProfile) throw new TalentProfileNotFoundError();
  return toTalentProfileResponse(updatedProfile);
}
