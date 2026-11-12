import { prisma } from "../../database/client.js";
import type { CompanyRegistrationInput } from "./auth.schemas.js";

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

export type CreateCompanyAccountInput = Omit<CompanyRegistrationInput, "password"> & {
  passwordHash: string;
  sessionTokenHash: string;
  sessionExpiresAt: Date;
};

export async function createCompanyAccount(input: CreateCompanyAccountInput) {
  return prisma.user.create({
    data: {
      email: input.email,
      passwordHash: input.passwordHash,
      role: "COMPANY",
      companyProfile: {
        create: {
          companyName: input.companyName,
          contactName: input.contactName,
          verificationStatus: "PENDING",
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
