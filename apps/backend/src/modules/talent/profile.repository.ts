import type { CareerPath } from "@prisma/client";
import { prisma } from "../../database/client.js";
import { profileFields } from "./profile.shared.js";

export type TalentProfileUpdateData = {
  firstName: string;
  lastName: string;
  careerPath: CareerPath | null;
  skills: string[];
  education: string | null;
  bio: string | null;
  isComplete: boolean;
};

export async function findTalentProfileByUserId(userId: string) {
  return prisma.studentProfile.findUnique({
    where: { userId },
    select: profileFields,
  });
}

export async function updateTalentProfileByUserId(userId: string, profile: TalentProfileUpdateData) {
  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.studentProfile.updateMany({
      where: { userId },
      data: {
        firstName: profile.firstName,
        lastName: profile.lastName,
        careerPath: profile.careerPath,
        skills: profile.skills,
        education: profile.education,
        bio: profile.bio,
        isComplete: profile.isComplete,
      },
    });
    if (updated.count !== 1) return null;

    return transaction.studentProfile.findUnique({
      where: { userId },
      select: profileFields,
    });
  });
}
