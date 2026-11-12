import { prisma } from "../../database/client.js";

export type CreateTalentAccountInput = {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  sessionTokenHash: string;
  sessionExpiresAt: Date;
};

export async function createTalentAccount(input: CreateTalentAccountInput) {
  return prisma.user.create({
    data: {
      email: input.email,
      passwordHash: input.passwordHash,
      role: "TALENT",
      studentProfile: {
        create: {
          firstName: input.firstName,
          lastName: input.lastName,
        },
      },
      sessions: {
        create: {
          token: input.sessionTokenHash,
          expiresAt: input.sessionExpiresAt,
        },
      },
    },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });
}
