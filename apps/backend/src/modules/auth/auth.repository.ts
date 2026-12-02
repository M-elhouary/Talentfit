import { prisma } from "../../database/client.js";
import type { CompanyRegistrationInput, LoginInput } from "./auth.schemas.js";

export type CreateTalentAccountInput = {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  verificationTokenHash: string;
  verificationTokenExpiresAt: Date;
  emailOutboxPayloadEncrypted: string;
};

export async function createTalentAccount(input: CreateTalentAccountInput) {
  return prisma.user.create({
    data: {
      email: input.email,
      password: input.passwordHash,
      role: "TALENT",
      studentProfile: {
        create: {
          firstName: input.firstName,
          lastName: input.lastName,
        },
      },
      emailVerificationTokens: {
        create: {
          tokenHash: input.verificationTokenHash,
          expiresAt: input.verificationTokenExpiresAt,
        },
      },
      emailOutbox: {
        create: {
          recipient: input.email,
          encryptedPayload: input.emailOutboxPayloadEncrypted,
          expiresAt: input.verificationTokenExpiresAt,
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
  verificationTokenHash: string;
  verificationTokenExpiresAt: Date;
  emailOutboxPayloadEncrypted: string;
};

export async function createCompanyAccount(input: CreateCompanyAccountInput) {
  return prisma.user.create({
    data: {
      email: input.email,
      password: input.passwordHash,
      role: "COMPANY",
      companyProfile: {
        create: {
          companyName: input.companyName,
          contactName: input.contactName,
          verificationStatus: "PENDING",
        },
      },
      emailVerificationTokens: {
        create: {
          tokenHash: input.verificationTokenHash,
          expiresAt: input.verificationTokenExpiresAt,
        },
      },
      emailOutbox: {
        create: {
          recipient: input.email,
          encryptedPayload: input.emailOutboxPayloadEncrypted,
          expiresAt: input.verificationTokenExpiresAt,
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

export async function findUserForLogin(email: LoginInput["email"]) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      password: true,
      role: true,
      isActive: true,
      emailVerified: true,
    },
  });

  if (!user) {
    return null;
  }

  return {
    ...user,
    passwordHash: user.password,
  };
}

export async function findActiveVerifiedUserForPasswordReset(email: string) {
  return prisma.user.findFirst({
    where: {
      email,
      isActive: true,
      emailVerified: true,
    },
    select: {
      id: true,
      email: true,
      password: true,
    },
  });
}

export async function findActiveVerifiedUserById(userId: string) {
  return prisma.user.findFirst({
    where: {
      id: userId,
      isActive: true,
      emailVerified: true,
    },
    select: {
      id: true,
      password: true,
    },
  });
}

export async function createPasswordResetEmailOutbox(input: {
  userId: string;
  recipient: string;
  encryptedPayload: string;
  expiresAt: Date;
}): Promise<void> {
  await prisma.emailOutbox.create({
    data: {
      userId: input.userId,
      recipient: input.recipient,
      encryptedPayload: input.encryptedPayload,
      expiresAt: input.expiresAt,
    },
    select: { id: true },
  });
}

export async function updatePasswordIfCurrentHashMatches(input: {
  userId: string;
  currentPasswordHash: string;
  newPasswordHash: string;
}): Promise<boolean> {
  return prisma.$transaction(async (transaction: any) => {
    const updatedUser = await transaction.user.updateMany({
      where: {
        id: input.userId,
        password: input.currentPasswordHash,
        isActive: true,
        emailVerified: true,
      },
      data: { password: input.newPasswordHash },
    });

    if (updatedUser.count !== 1) {
      return false;
    }

    await transaction.session.updateMany({
      where: { userId: input.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return true;
  });
}

export async function consumeEmailVerificationToken(tokenHash: string, now: Date): Promise<boolean> {
  return prisma.$transaction(async (transaction: any) => {
    const token = await transaction.emailVerificationToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
      select: { id: true, userId: true },
    });

    if (!token) {
      return false;
    }

    const consumed = await transaction.emailVerificationToken.updateMany({
      where: {
        id: token.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    if (consumed.count !== 1) {
      return false;
    }

    await transaction.user.update({
      where: { id: token.userId },
      data: { emailVerified: true },
    });
    await transaction.session.updateMany({
      where: { userId: token.userId, revokedAt: null },
      data: { revokedAt: now },
    });

    return true;
  });
}

export async function createLoginSession(
  userId: string,
  sessionTokenHash: string,
  sessionExpiresAt: Date,
): Promise<boolean> {
  return prisma.$transaction(async (transaction: any) => {
    const activeUser = await transaction.user.updateMany({
      where: { id: userId, isActive: true, emailVerified: true },
      data: { lastLoginAt: new Date() },
    });

    if (activeUser.count !== 1) {
      return false;
    }

    await transaction.session.create({
      data: {
        userId,
        token: sessionTokenHash,
        expiresAt: sessionExpiresAt,
      },
    });

    return true;
  });
}

export async function revokeSessionByTokenHash(sessionTokenHash: string): Promise<void> {
  await prisma.session.updateMany({
    where: {
      token: sessionTokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function findUserForSession(sessionTokenHash: string, now: Date) {
  const session = await prisma.session.findFirst({
    where: {
      token: sessionTokenHash,
      expiresAt: { gt: now },
      revokedAt: null,
    },
    select: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          emailVerified: true,
        },
      },
    },
  });

  return session?.user ?? null;
}
