import {
  findTalentProfileByUserId,
  updateTalentProfileByUserId,
} from "./profile.repository.js";
import type { TalentProfileUpdateInput } from "./profile.schemas.js";
import { missingProfileFields } from "./profile.shared.js";

export class TalentProfileNotFoundError extends Error {
  constructor() {
    super("Talent profile was not found.");
    this.name = "TalentProfileNotFoundError";
  }
}

export async function getTalentProfile(userId: string) {
  const profile = await findTalentProfileByUserId(userId);
  if (!profile) throw new TalentProfileNotFoundError();
  return profile;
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
  return updatedProfile;
}
