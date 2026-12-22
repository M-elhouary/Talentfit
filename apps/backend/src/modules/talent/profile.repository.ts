import type { CareerPath, Prisma } from "@prisma/client";
import { prisma } from "../../database/client.js";
import { profileFields } from "./profile.shared.js";

export async function lockTalentProfileMedia(
  transaction: Prisma.TransactionClient,
  userId: string,
) {
  await transaction.$queryRaw`
    SELECT "id"
    FROM "student_profiles"
    WHERE "user_id" = ${userId}::uuid
    FOR UPDATE
  `;
  return transaction.studentProfile.findUnique({
    where: { userId },
    select: { avatarPath: true, resumePath: true },
  });
}

export type TalentProfileUpdateData = {
  firstName: string;
  lastName: string;
  careerPath: CareerPath | null;
  skills: string[];
  education: string | null;
  bio: string | null;
  professionalTitle?: string | null;
  location?: string | null;
  experience?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  availability?: string | null;
};

export async function findTalentProfileByUserId(userId: string) {
  return prisma.studentProfile.findUnique({
    where: { userId },
    select: profileFields,
  });
}

export async function updateTalentProfileByUserId(userId: string, profile: TalentProfileUpdateData) {
  return prisma.$transaction(async (transaction) => {
    const data = {
      firstName: profile.firstName,
      lastName: profile.lastName,
      careerPath: profile.careerPath,
      skills: profile.skills,
      education: profile.education,
      bio: profile.bio,
      ...(profile.professionalTitle !== undefined ? { professionalTitle: profile.professionalTitle } : {}),
      ...(profile.location !== undefined ? { location: profile.location } : {}),
      ...(profile.experience !== undefined ? { experience: profile.experience } : {}),
      ...(profile.githubUrl !== undefined ? { githubUrl: profile.githubUrl } : {}),
      ...(profile.linkedinUrl !== undefined ? { linkedinUrl: profile.linkedinUrl } : {}),
      ...(profile.portfolioUrl !== undefined ? { portfolioUrl: profile.portfolioUrl } : {}),
      ...(profile.availability !== undefined ? { availability: profile.availability } : {}),
    };
    const updated = await transaction.studentProfile.updateMany({
      where: { userId },
      data,
    });
    if (updated.count !== 1) return null;

    return transaction.studentProfile.findUnique({
      where: { userId },
      select: profileFields,
    });
  });
}

export async function findTalentAvatar(userId: string) {
  return prisma.studentProfile.findFirst({
    where: {
      userId,
      user: { is: { isActive: true } },
    },
    select: { avatarPath: true },
  });
}

export async function findTalentResume(userId: string) {
  return prisma.studentProfile.findFirst({
    where: {
      userId,
      user: { is: { isActive: true } },
    },
    select: { resumePath: true },
  });
}

export async function replaceTalentProfileMedia(
  userId: string,
  field: "avatarPath" | "resumePath",
  mediaPath: string | null,
): Promise<{ found: false } | { found: true; previousPath: string | null }> {
  return prisma.$transaction(async (transaction) => {
    const profile = await lockTalentProfileMedia(transaction, userId);
    if (!profile) return { found: false };

    await transaction.studentProfile.update({
      where: { userId },
      data: field === "avatarPath" ? { avatarPath: mediaPath } : { resumePath: mediaPath },
    });
    return {
      found: true,
      previousPath: profile[field],
    };
  });
}
