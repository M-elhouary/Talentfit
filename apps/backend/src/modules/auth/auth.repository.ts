import { prisma } from "../../database/client.js";
import { lockTalentProfileMedia } from "../talent/profile.repository.js";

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
    },
  });
}

export async function findUserForLogin(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      password: true,
      emailVerified: true,
    },
  });
}

export async function findUserByGoogleSubject(googleSubject: string) {
  return prisma.user.findUnique({
    where: { googleSubject },
    select: {
      id: true,
      email: true,
    },
  });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
}

export async function createGoogleUser(input: {
  googleSubject: string;
  email: string;
  firstName?: string;
  lastName?: string;
}) {
  return prisma.user.create({
    data: {
      email: input.email,
      password: null,
      googleSubject: input.googleSubject,
      emailVerified: true,
      ...(input.firstName && input.lastName
        ? {
            studentProfile: {
              create: {
                firstName: input.firstName,
                lastName: input.lastName,
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      email: true,
    },
  });
}

export async function findVerifiedUserForPasswordReset(email: string) {
  return prisma.user.findFirst({
    where: {
      email,
      emailVerified: true,
    },
    select: {
      id: true,
      email: true,
      password: true,
    },
  });
}

export async function findVerifiedUserById(userId: string) {
  return prisma.user.findFirst({
    where: {
      id: userId,
      emailVerified: true,
    },
    select: {
      id: true,
      password: true,
    },
  });
}

export async function findUserForEmailChange(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, isActive: true, emailVerified: true },
    select: { id: true, email: true, password: true },
  });
}

export async function isEmailAddressInUse(email: string, userId: string): Promise<boolean> {
  const user = await prisma.user.findFirst({
    where: { email, id: { not: userId } },
    select: { id: true },
  });
  return user !== null;
}

export async function createEmailChangeRequest(input: {
  userId: string;
  newEmail: string;
  tokenHash: string;
  expiresAt: Date;
  encryptedPayload: string;
}): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    await transaction.emailChangeRequest.upsert({
      where: { userId: input.userId },
      create: {
        userId: input.userId,
        newEmail: input.newEmail,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
      update: {
        newEmail: input.newEmail,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
    await transaction.emailOutbox.create({
      data: {
        userId: input.userId,
        recipient: input.newEmail,
        encryptedPayload: input.encryptedPayload,
        expiresAt: input.expiresAt,
      },
      select: { id: true },
    });
  });
}

export async function consumeEmailChangeRequest(tokenHash: string, now: Date): Promise<boolean> {
  return prisma.$transaction(async (transaction) => {
    const request = await transaction.emailChangeRequest.findUnique({
      where: { tokenHash },
      select: { userId: true, newEmail: true, expiresAt: true },
    });
    if (!request || request.expiresAt <= now) {
      return false;
    }

    const claimed = await transaction.emailChangeRequest.deleteMany({
      where: {
        userId: request.userId,
        tokenHash,
        expiresAt: { gt: now },
      },
    });
    if (claimed.count !== 1) {
      return false;
    }

    const updatedUser = await transaction.user.updateMany({
      where: { id: request.userId, isActive: true, emailVerified: true },
      data: { email: request.newEmail },
    });
    return updatedUser.count === 1;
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
  currentPasswordHash: string | null;
  newPasswordHash: string;
}): Promise<string[] | null> {
  return prisma.$transaction(async (transaction) => {
    const updatedUser = await transaction.user.updateMany({
      where: {
        id: input.userId,
        password: input.currentPasswordHash,
        emailVerified: true,
      },
      data: { password: input.newPasswordHash },
    });

    if (updatedUser.count !== 1) return null;

    const sessions = await transaction.session.findMany({
      where: { userId: input.userId, revokedAt: null },
      select: { id: true },
    });
    await transaction.session.updateMany({
      where: { userId: input.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return sessions.map(({ id }) => id);
  });
}

export async function consumeEmailVerificationToken(tokenHash: string, now: Date): Promise<string[] | null> {
  return prisma.$transaction(async (transaction) => {
    const token = await transaction.emailVerificationToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
      select: { id: true, userId: true },
    });

    if (!token) return null;

    const consumed = await transaction.emailVerificationToken.updateMany({
      where: {
        id: token.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    if (consumed.count !== 1) return null;

    await transaction.user.update({
      where: { id: token.userId },
      data: { emailVerified: true },
    });
    const sessions = await transaction.session.findMany({
      where: { userId: token.userId, revokedAt: null },
      select: { id: true },
    });
    await transaction.session.updateMany({
      where: { userId: token.userId, revokedAt: null },
      data: { revokedAt: now },
    });

    return sessions.map(({ id }) => id);
  });
}

export async function createLoginSession(
  userId: string,
  sessionTokenHash: string,
  sessionExpiresAt: Date,
): Promise<boolean> {
  return prisma.$transaction(async (transaction) => {
    const eligibleUser = await transaction.user.updateMany({
      where: { id: userId, emailVerified: true },
      data: { isActive: true },
    });

    if (eligibleUser.count !== 1) {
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

export async function revokeSessionByTokenHash(sessionTokenHash: string): Promise<string | null> {
  return prisma.$transaction(async (transaction) => {
    const session = await transaction.session.findUnique({
      where: { token: sessionTokenHash },
      select: { id: true },
    });
    if (!session) return null;

    await transaction.session.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return session.id;
  });
}

export async function deleteUserById(userId: string): Promise<{
  avatarPath: string | null;
  resumePath: string | null;
  sessionIds: string[];
} | null> {
  return prisma.$transaction(async (transaction) => {
    const profile = await lockTalentProfileMedia(transaction, userId);
    const sessions = await transaction.session.findMany({
      where: { userId },
      select: { id: true },
    });
    const result = await transaction.user.deleteMany({
      where: { id: userId },
    });

    if (result.count !== 1) return null;
    return {
      avatarPath: profile?.avatarPath ?? null,
      resumePath: profile?.resumePath ?? null,
      sessionIds: sessions.map(({ id }) => id),
    };
  });
}

export async function deactivateUserById(userId: string): Promise<string[] | null> {
  return prisma.$transaction(async (transaction) => {
    const result = await transaction.user.updateMany({
      where: { id: userId, isActive: true },
      data: { isActive: false },
    });

    if (result.count !== 1) return null;

    const sessions = await transaction.session.findMany({
      where: { userId, revokedAt: null },
      select: { id: true },
    });
    await transaction.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return sessions.map(({ id }) => id);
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
      id: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          isActive: true,
          emailVerified: true,
        },
      },
    },
  });

  return session ?? null;
}

export async function findActiveSessionIds(sessionIds: readonly string[], now: Date): Promise<string[]> {
  if (sessionIds.length === 0) return [];

  const sessions = await prisma.session.findMany({
    where: {
      id: { in: [...sessionIds] },
      expiresAt: { gt: now },
      revokedAt: null,
      user: { is: { isActive: true, emailVerified: true } },
    },
    select: { id: true },
  });
  return sessions.map(({ id }) => id);
}
