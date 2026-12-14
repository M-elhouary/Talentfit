import { prisma } from "../../database/client.js";

export async function findPublicTalentProfile(userId: string) {
  return prisma.studentProfile.findFirst({
    where: {
      userId,
      user: {
        is: {
          role: "TALENT",
          isActive: true,
        },
      },
    },
    select: {
      userId: true,
      firstName: true,
      lastName: true,
      professionalTitle: true,
      availability: true,
      location: true,
      bio: true,
      skills: true,
      experience: true,
      education: true,
      githubUrl: true,
      linkedinUrl: true,
      avatarPath: true,
    },
  });
}
