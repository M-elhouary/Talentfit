import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import express from "express";
import { decryptEmailPayload } from "../src/modules/email/email-outbox-crypto.js";
import { requestIdMiddleware } from "../src/middleware/request-id.js";
import { getGoogleOAuthStateCookie } from "../src/modules/auth/session-cookie.js";
import {
  parseForgotPasswordBody,
  parseLoginBody,
  parseRequestEmailChangeBody,
  parseResetPasswordBody,
  parseTalentRegistrationBody,
  parseVerifyEmailBody,
} from "../src/modules/auth/auth.schemas.js";

function uniqueEmail(): string {
  return `auth-test-${randomUUID()}@example.test`;
}

function getTokenFromEmailOutbox(encryptedPayload: string | null): string {
  assert.ok(encryptedPayload);
  const encryptionKey = Buffer.from(process.env.EMAIL_OUTBOX_ENCRYPTION_KEY ?? "", "hex");
  const payload: unknown = JSON.parse(decryptEmailPayload(encryptedPayload, encryptionKey));
  if (
    typeof payload !== "object"
    || payload === null
    || !("verificationUrl" in payload)
    || typeof payload.verificationUrl !== "string"
  ) {
    throw new Error("Email outbox payload does not include a verification URL.");
  }

  const verificationUrl = new URL(payload.verificationUrl);
  const token = verificationUrl.searchParams.get("token");
  assert.ok(token);
  return token;
}

function getEmailChangeTokenFromOutbox(encryptedPayload: string | null): string {
  assert.ok(encryptedPayload);
  const encryptionKey = Buffer.from(process.env.EMAIL_OUTBOX_ENCRYPTION_KEY ?? "", "hex");
  const payload: unknown = JSON.parse(decryptEmailPayload(encryptedPayload, encryptionKey));
  if (
    typeof payload !== "object"
    || payload === null
    || !("type" in payload)
    || payload.type !== "EMAIL_CHANGE"
    || !("verificationUrl" in payload)
    || typeof payload.verificationUrl !== "string"
  ) {
    throw new Error("Email outbox payload does not include an email change URL.");
  }

  const verificationUrl = new URL(payload.verificationUrl);
  assert.equal(verificationUrl.searchParams.get("purpose"), "email-change");
  const token = verificationUrl.searchParams.get("token");
  assert.ok(token);
  return token;
}

test("registration and verification validators reject invalid or unknown input", () => {
  const talent = parseTalentRegistrationBody({
    firstName: " Ada ",
    lastName: " Lovelace ",
    email: " ADA@EXAMPLE.TEST ",
    password: "StrongPass123",
  });
  assert.deepEqual(talent, {
    success: true,
    data: {
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.test",
      password: "StrongPass123",
    },
  });

  const invalidTalent = parseTalentRegistrationBody({
    firstName: " ",
    lastName: "Lovelace",
    email: "not-an-email",
    password: "weak",
    careerPath: "BACKEND",
  });
  assert.equal(invalidTalent.success, false);
  if (!invalidTalent.success) {
    assert.ok(invalidTalent.details.some(issue => issue.field === "careerPath"));
  }

  assert.equal(parseLoginBody({ email: " USER@EXAMPLE.TEST ", password: " password " }).success, true);
  assert.equal(parseLoginBody({ email: "user@example.test", password: "" }).success, false);
  assert.deepEqual(parseVerifyEmailBody({ token: "A".repeat(43) }), {
    success: true,
    data: { token: "A".repeat(43) },
  });
  assert.equal(parseVerifyEmailBody({ token: "invalid" }).success, false);
  assert.equal(parseVerifyEmailBody({ token: "A".repeat(43), email: "ada@example.test" }).success, false);
});

test("email change validator normalizes the new address and rejects invalid input", () => {
  assert.deepEqual(parseRequestEmailChangeBody({
    newEmail: " NEW@EXAMPLE.TEST ",
    currentPassword: "CurrentPassword123",
  }), {
    success: true,
    data: {
      newEmail: "new@example.test",
      currentPassword: "CurrentPassword123",
    },
  });
  assert.equal(parseRequestEmailChangeBody({
    newEmail: "invalid",
    currentPassword: "CurrentPassword123",
  }).success, false);
  assert.equal(parseRequestEmailChangeBody({
    newEmail: "new@example.test",
    currentPassword: "",
  }).success, false);
  assert.equal(parseRequestEmailChangeBody({
    newEmail: "new@example.test",
    currentPassword: "CurrentPassword123",
    token: "unexpected",
  }).success, false);
});

test("Google OAuth state cookie must contain exactly one valid state value", () => {
  const state = "a".repeat(43);
  assert.equal(getGoogleOAuthStateCookie(`sid=session; google_oauth_state=${state}`), state);
  assert.equal(
    getGoogleOAuthStateCookie(`google_oauth_state=${state}; google_oauth_state=${state}`),
    undefined,
  );
  assert.equal(getGoogleOAuthStateCookie("google_oauth_state=invalid"), undefined);
});

test("forgot and reset password validators normalize email and reject invalid input", () => {
  assert.deepEqual(parseForgotPasswordBody({ email: " ADA@EXAMPLE.TEST " }), {
    success: true,
    data: { email: "ada@example.test" },
  });
  assert.equal(parseForgotPasswordBody({ email: "invalid" }).success, false);
  assert.equal(parseForgotPasswordBody({ email: "ada@example.test", extra: true }).success, false);

  assert.deepEqual(parseResetPasswordBody({
    token: " signed-reset-token ",
    newPassword: "StrongPass123",
  }), {
    success: true,
    data: { token: "signed-reset-token", newPassword: "StrongPass123" },
  });
  assert.equal(parseResetPasswordBody({ token: "", newPassword: "StrongPass123" }).success, false);
  assert.equal(parseResetPasswordBody({ token: "token", newPassword: "weakpass123" }).success, false);
  assert.equal(parseResetPasswordBody({ token: "token", newPassword: "StrongPass" }).success, false);
  assert.equal(parseResetPasswordBody({
    token: "token",
    newPassword: "StrongPass123",
    confirmPassword: "StrongPass123",
  }).success, false);
});

const authTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!authTestDatabaseUrl) {
  test("database-backed auth tests require AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const testDatabaseName = decodeURIComponent(new URL(authTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(testDatabaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = authTestDatabaseUrl;
  process.env.SMTP_HOST = "smtp.example.test";
  process.env.SMTP_PORT = "1025";
  process.env.SMTP_SECURE = "false";
  process.env.EMAIL_FROM = "Talentfit <no-reply@example.test>";
  process.env.APP_PUBLIC_URL = "https://talentfit.example.test";
  process.env.EMAIL_OUTBOX_ENCRYPTION_KEY = "a".repeat(64);
  process.env.PASSWORD_RESET_TOKEN_SECRET = "b".repeat(64);

  const [
    { prisma },
    authRepository,
    authService,
    googleOAuthService,
    passwordResetTokens,
    authController,
    sessionController,
    authMiddleware,
    profileMediaService,
  ] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/auth/auth.repository.js"),
    import("../src/modules/auth/auth.service.js"),
    import("../src/modules/auth/google-oauth.service.js"),
    import("../src/modules/auth/password-reset-token.js"),
    import("../src/modules/auth/auth.controller.js"),
    import("../src/modules/auth/session.controller.js"),
    import("../src/middleware/auth.js"),
    import("../src/modules/talent/profile-media.service.js"),
  ]);
  const { createTalentAccount } = authRepository;
  const { findOrCreateGoogleUser, GoogleAccountLinkRequiredError } = googleOAuthService;
  const {
    EmailAlreadyRegisteredError,
    EmailChangeUnchangedError,
    EmailNotVerifiedError,
    InvalidCurrentPasswordError,
    InvalidEmailChangeTokenError,
    InvalidPasswordResetTokenError,
    InvalidCredentialsError,
    registerTalent,
    requestPasswordReset,
    requestEmailChange,
    confirmEmailChange,
    resetPassword,
    signIn,
    deleteAccount,
    verifyEmail,
    getSessionUser,
    InvalidEmailVerificationTokenError,
  } = authService;
  const { getPasswordResetTokenKey, verifyPasswordResetToken } = passwordResetTokens;
  const { createPasswordResetToken } = passwordResetTokens;
  const { uploadTalentAvatar, uploadTalentResume } = profileMediaService;
  const {
    deactivateAccountController,
    forgotPasswordController,
    resetPasswordController,
  } = authController;
  const { getSessionController } = sessionController;
  const { requireAuth } = authMiddleware;

  after(async () => {
    await prisma.$disconnect();
  });

  test("Talent registration atomically persists profile and verification email without a session", async (context) => {
    const talentEmail = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email: talentEmail } });
    });

    const parsedTalent = parseTalentRegistrationBody({
      firstName: "Ada",
      lastName: "Lovelace",
      email: talentEmail,
      password: "StrongPass123",
    });
    assert.equal(parsedTalent.success, true);
    if (!parsedTalent.success) return;

    const talentResult = await registerTalent(parsedTalent.data);
    const talent = await prisma.user.findUniqueOrThrow({
      where: { id: talentResult.user.id },
      include: {
        studentProfile: true,
        sessions: true,
        emailVerificationTokens: true,
        emailOutbox: true,
      },
    });
    assert.equal(talent.studentProfile?.firstName, "Ada");
    assert.equal(talent.studentProfile?.lastName, "Lovelace");
    assert.equal(talent.studentProfile?.careerPath, null);
    assert.equal(talent.sessions.length, 0);
    assert.equal(talent.emailVerificationTokens.length, 1);
    assert.equal(talent.emailOutbox.length, 1);
    assert.equal(talent.emailOutbox[0].recipient, talentEmail);
    assert.equal(talent.emailOutbox[0].status, "PENDING");
    assert.equal(
      talent.emailOutbox[0].expiresAt.getTime(),
      talent.emailVerificationTokens[0].expiresAt.getTime(),
    );
    const talentVerificationToken = getTokenFromEmailOutbox(talent.emailOutbox[0].encryptedPayload);
    assert.ok(!talent.emailOutbox[0].encryptedPayload?.includes(talentVerificationToken));
    assert.equal(
      talent.emailVerificationTokens[0].tokenHash,
      createHash("sha256").update(talentVerificationToken).digest("hex"),
    );
    assert.ok(talent.emailVerificationTokens[0].expiresAt > new Date());
    assert.ok(talent.emailVerificationTokens[0].expiresAt.getTime() <= Date.now() + 24 * 60 * 60 * 1000);
    assert.ok(talent.password);
    assert.match(talent.password, /^scrypt\$[0-9a-f]+\$[0-9a-f]{128}$/i);
    assert.notEqual(talent.password, "StrongPass123");

  });

  test("Google identity creates a normal verified Talent user and refuses email-only account linking", async (context) => {
    const googleEmail = uniqueEmail();
    const googleEmailWithoutProfile = uniqueEmail();
    const existingEmail = uniqueEmail();
    const googleSubject = `google-subject-${randomUUID()}`;
    context.after(async () => {
      await prisma.user.deleteMany({
        where: { email: { in: [googleEmail, googleEmailWithoutProfile, existingEmail] } },
      });
    });

    const googleUser = await findOrCreateGoogleUser({
      googleSubject,
      email: googleEmail,
      firstName: "Ada",
      lastName: "Lovelace",
    });
    const storedGoogleUser = await prisma.user.findUniqueOrThrow({
      where: { id: googleUser.id },
      include: { studentProfile: true },
    });
    assert.equal(storedGoogleUser.emailVerified, true);
    assert.equal(storedGoogleUser.password, null);
    assert.equal(storedGoogleUser.googleSubject, googleSubject);
    assert.equal(storedGoogleUser.studentProfile?.firstName, "Ada");
    assert.equal(storedGoogleUser.studentProfile?.lastName, "Lovelace");

    const returningUser = await findOrCreateGoogleUser({
      googleSubject,
      email: googleEmail,
    });
    assert.equal(returningUser.id, googleUser.id);

    const googleUserWithoutProfile = await findOrCreateGoogleUser({
      googleSubject: `google-subject-${randomUUID()}`,
      email: googleEmailWithoutProfile,
    });
    const storedUserWithoutProfile = await prisma.user.findUniqueOrThrow({
      where: { id: googleUserWithoutProfile.id },
      include: { studentProfile: true },
    });
    assert.equal(storedUserWithoutProfile.studentProfile, null);

    await prisma.user.create({
      data: { email: existingEmail, password: "existing-password-hash", emailVerified: true },
    });
    await assert.rejects(
      findOrCreateGoogleUser({
        googleSubject: `google-subject-${randomUUID()}`,
        email: existingEmail,
      }),
      GoogleAccountLinkRequiredError,
    );
  });

  test("account deletion removes account records and uploaded profile media", async (context) => {
    const mediaDirectory = await mkdtemp(join(tmpdir(), "talentfit-account-delete-"));
    const originalMediaDirectory = process.env.MEDIA_STORAGE_DIR;
    process.env.MEDIA_STORAGE_DIR = mediaDirectory;
    const email = uniqueEmail();
    context.after(async () => {
      try {
        await prisma.user.deleteMany({ where: { email } });
      } finally {
        if (originalMediaDirectory === undefined) delete process.env.MEDIA_STORAGE_DIR;
        else process.env.MEDIA_STORAGE_DIR = originalMediaDirectory;
        await rm(mediaDirectory, { recursive: true, force: true });
      }
    });

    const user = await prisma.user.create({
      data: {
        email,
        password: "existing-password-hash",
        emailVerified: true,
        studentProfile: {
          create: {
            firstName: "Ada",
            lastName: "Lovelace",
          },
        },
        sessions: {
          create: {
            token: createHash("sha256").update(randomUUID()).digest("hex"),
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
      },
    });

    await uploadTalentAvatar(user.id, {
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
      mimetype: "image/jpeg",
      size: 4,
    });
    await uploadTalentResume(user.id, {
      buffer: Buffer.from("%PDF-1.7\nresume"),
      mimetype: "application/pdf",
      size: Buffer.byteLength("%PDF-1.7\nresume"),
    });
    assert.equal((await readdir(mediaDirectory)).length, 2);

    assert.equal(await deleteAccount(user.id), true);
    assert.equal(await prisma.user.findUnique({ where: { id: user.id } }), null);
    assert.equal(await prisma.studentProfile.count({ where: { userId: user.id } }), 0);
    assert.equal(await prisma.session.count({ where: { userId: user.id } }), 0);
    assert.deepEqual(await readdir(mediaDirectory), []);
  });

  test("concurrent resume replacements remove superseded uploads", async (context) => {
    const mediaDirectory = await mkdtemp(join(tmpdir(), "talentfit-media-replacement-"));
    const originalMediaDirectory = process.env.MEDIA_STORAGE_DIR;
    process.env.MEDIA_STORAGE_DIR = mediaDirectory;
    const email = uniqueEmail();
    context.after(async () => {
      try {
        await prisma.user.deleteMany({ where: { email } });
      } finally {
        if (originalMediaDirectory === undefined) delete process.env.MEDIA_STORAGE_DIR;
        else process.env.MEDIA_STORAGE_DIR = originalMediaDirectory;
        await rm(mediaDirectory, { recursive: true, force: true });
      }
    });

    const user = await prisma.user.create({
      data: {
        email,
        password: "existing-password-hash",
        emailVerified: true,
        studentProfile: {
          create: {
            firstName: "Ada",
            lastName: "Lovelace",
          },
        },
      },
    });

    await Promise.all(Array.from({ length: 16 }, (_, index) => {
      const buffer = Buffer.from(`%PDF-1.7\nresume-${index}`);
      return uploadTalentResume(user.id, {
        buffer,
        mimetype: "application/pdf",
        size: buffer.length,
      });
    }));

    const profile = await prisma.studentProfile.findUniqueOrThrow({
      where: { userId: user.id },
      select: { resumePath: true },
    });
    assert.ok(profile.resumePath);
    assert.deepEqual(await readdir(mediaDirectory), [profile.resumePath]);
  });

  test("account deactivation disables the user and revokes sessions without deleting account data", async (context) => {
    const email = uniqueEmail();
    const rawSessionToken = randomBytes(32).toString("base64url");
    const user = await prisma.user.create({
      data: {
        email,
        password: "existing-password-hash",
        emailVerified: true,
        studentProfile: {
          create: {
            firstName: "Ada",
            lastName: "Lovelace",
          },
        },
        sessions: {
          create: {
            token: createHash("sha256").update(rawSessionToken).digest("hex"),
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
      },
    });
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    const app = express();
    app.use(requestIdMiddleware);
    app.patch("/api/v1/auth/account/deactivate", requireAuth, deactivateAccountController);
    app.get("/api/v1/auth/session", getSessionController);
    const server = createServer(app);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    context.after(async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
      });
    });

    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}/api/v1/auth`;
    const guestSessionResponse = await fetch(`${url}/session`);
    assert.equal(guestSessionResponse.status, 200);
    assert.deepEqual(await guestSessionResponse.json(), { user: null });

    const signedInSessionResponse = await fetch(`${url}/session`, {
      headers: { Cookie: `sid=${rawSessionToken}` },
    });
    assert.equal(signedInSessionResponse.status, 200);
    const signedInSessionBody = await signedInSessionResponse.json() as { user?: { id?: string } };
    assert.equal(signedInSessionBody.user?.id, user.id);

    const deactivateResponse = await fetch(`${url}/account/deactivate`, {
      method: "PATCH",
      headers: { Cookie: `sid=${rawSessionToken}` },
    });
    assert.equal(deactivateResponse.status, 204);

    const deactivatedUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.equal(deactivatedUser.isActive, false);
    assert.equal(await prisma.studentProfile.count({ where: { userId: user.id } }), 1);
    assert.equal(await prisma.session.count({ where: { userId: user.id, revokedAt: { not: null } } }), 1);
    const sessionResponse = await fetch(`${url}/session`, {
      headers: { Cookie: `sid=${rawSessionToken}` },
    });
    assert.equal(sessionResponse.status, 200);
    assert.deepEqual(await sessionResponse.json(), { user: null });
  });

  test("password reset queues email for verified users, including inactive users", async (context) => {
    const activeVerifiedEmail = uniqueEmail();
    const inactiveEmail = uniqueEmail();
    const unverifiedEmail = uniqueEmail();
    const storedPasswordHash = "test-stored-password-hash";
    context.after(async () => {
      await prisma.user.deleteMany({
        where: { email: { in: [activeVerifiedEmail, inactiveEmail, unverifiedEmail] } },
      });
    });

    test("forgot password endpoint returns the same generic response for known and unknown emails", async (context) => {
      const knownEmail = uniqueEmail();
      const user = await prisma.user.create({
        data: {
          email: knownEmail,
          password: "existing-password-hash",
          emailVerified: true,
        },
      });
      context.after(async () => {
        await prisma.user.delete({ where: { id: user.id } });
      });

      const app = express();
      app.use(express.json());
      app.use(requestIdMiddleware);
      app.post("/forgot-password", forgotPasswordController);

      const server = createServer(app);
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      context.after(async () => {
        server.closeAllConnections();
        await new Promise<void>((resolve, reject) => {
          server.close(error => error ? reject(error) : resolve());
        });
      });

      const address = server.address();
      assert.ok(address && typeof address !== "string");
      const url = `http://127.0.0.1:${address.port}/forgot-password`;
      const sendRequest = (email: string) => fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const knownResponse = await sendRequest(knownEmail);
      const unknownResponse = await sendRequest(uniqueEmail());
      const knownBody = await knownResponse.json() as { message?: string; requestId?: string };
      const unknownBody = await unknownResponse.json() as { message?: string; requestId?: string };

      assert.equal(knownResponse.status, 200);
      assert.equal(unknownResponse.status, 200);
      assert.equal(knownBody.message, "If an account exists for this email, password reset instructions will be sent.");
      assert.equal(unknownBody.message, knownBody.message);
      assert.ok(knownBody.requestId);
      assert.ok(unknownBody.requestId);
      assert.equal(await prisma.emailOutbox.count({ where: { userId: user.id } }), 1);
    });

    const activeVerifiedUser = await prisma.user.create({
      data: {
        email: activeVerifiedEmail,
        password: storedPasswordHash,
        emailVerified: true,
      },
    });
    const inactiveVerifiedUser = await prisma.user.create({
      data: {
        email: inactiveEmail,
        password: storedPasswordHash,
        isActive: false,
        emailVerified: true,
      },
    });
    await prisma.user.create({
      data: {
        email: unverifiedEmail,
        password: storedPasswordHash,
      },
    });

    await requestPasswordReset({ email: activeVerifiedEmail });
    await requestPasswordReset({ email: inactiveEmail });
    await requestPasswordReset({ email: unverifiedEmail });
    await requestPasswordReset({ email: uniqueEmail() });

    const queuedEmails = await prisma.emailOutbox.findMany({
      where: { userId: activeVerifiedUser.id },
    });
    assert.equal(queuedEmails.length, 1);
    assert.ok(queuedEmails[0].expiresAt > new Date());
    assert.ok(queuedEmails[0].expiresAt.getTime() <= Date.now() + 30 * 60 * 1000);

    const emailPayload: unknown = JSON.parse(
      decryptEmailPayload(
        queuedEmails[0].encryptedPayload ?? "",
        Buffer.from(process.env.EMAIL_OUTBOX_ENCRYPTION_KEY ?? "", "hex"),
      ),
    );
    if (
      typeof emailPayload !== "object"
      || emailPayload === null
      || !("type" in emailPayload)
      || emailPayload.type !== "PASSWORD_RESET"
      || !("resetUrl" in emailPayload)
      || typeof emailPayload.resetUrl !== "string"
    ) {
      assert.fail("Expected the outbox payload to contain a password reset link.");
    }

    const resetUrl = new URL(emailPayload.resetUrl);
    const token = resetUrl.searchParams.get("token");
    assert.ok(token);
    assert.equal(
      verifyPasswordResetToken(
        token,
        storedPasswordHash,
        getPasswordResetTokenKey(),
      )?.userId,
      activeVerifiedUser.id,
    );

    assert.equal(await prisma.emailOutbox.count({ where: { userId: activeVerifiedUser.id } }), 1);
    assert.equal(await prisma.emailOutbox.count({ where: { userId: inactiveVerifiedUser.id } }), 1);
    assert.equal(await prisma.emailOutbox.count({ where: { recipient: unverifiedEmail } }), 0);
  });

  test("inactive verified password reset updates the password once and revokes sessions", async (context) => {
    const email = uniqueEmail();
    const currentPasswordHash = "existing-password-hash";
    const sessionTokenHash = createHash("sha256").update(randomUUID()).digest("hex");
    const user = await prisma.user.create({
      data: {
        email,
        password: currentPasswordHash,
        emailVerified: true,
        isActive: false,
        sessions: {
          create: {
            token: sessionTokenHash,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        },
      },
    });
    context.after(async () => {
      await prisma.user.delete({ where: { id: user.id } });
    });

    const { token } = createPasswordResetToken(
      user.id,
      currentPasswordHash,
      getPasswordResetTokenKey(),
    );
    const resetAttempts = await Promise.allSettled([
      resetPassword({ token, newPassword: "FirstNewPassword123" }),
      resetPassword({ token, newPassword: "SecondNewPassword123" }),
    ]);

    assert.equal(resetAttempts.filter(result => result.status === "fulfilled").length, 1);
    const rejectedAttempt = resetAttempts.find(result => result.status === "rejected");
    assert.ok(rejectedAttempt && rejectedAttempt.status === "rejected");
    assert.ok(rejectedAttempt.reason instanceof InvalidPasswordResetTokenError);

    const updatedUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.ok(updatedUser.password);
    assert.match(updatedUser.password, /^scrypt\$[0-9a-f]+\$[0-9a-f]{128}$/i);
    assert.notEqual(updatedUser.password, currentPasswordHash);
    assert.equal(
      await prisma.session.count({ where: { userId: user.id, revokedAt: { not: null } } }),
      1,
    );

    await assert.rejects(
      resetPassword({ token, newPassword: "ThirdNewPassword123" }),
      InvalidPasswordResetTokenError,
    );
  });

  test("password reset can add a password to a Google-only account", async (context) => {
    const email = uniqueEmail();
    const googleSubject = `google-subject-${randomUUID()}`;
    const user = await prisma.user.create({
      data: {
        email,
        googleSubject,
        password: null,
        emailVerified: true,
      },
    });
    context.after(async () => {
      await prisma.user.delete({ where: { id: user.id } });
    });

    const { token } = createPasswordResetToken(
      user.id,
      null,
      getPasswordResetTokenKey(),
    );
    await resetPassword({ token, newPassword: "NewPassword123" });

    const updatedUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.ok(updatedUser.password);
    assert.match(updatedUser.password, /^scrypt\$[0-9a-f]+\$[0-9a-f]{128}$/i);
    assert.equal(updatedUser.googleSubject, googleSubject);
  });

  test("reset-password endpoint handles success, reused tokens, and invalid input", async (context) => {
    const email = uniqueEmail();
    const currentPasswordHash = "existing-password-hash";
    const user = await prisma.user.create({
      data: {
        email,
        password: currentPasswordHash,
        emailVerified: true,
      },
    });
    context.after(async () => {
      await prisma.user.delete({ where: { id: user.id } });
    });

    const { token } = createPasswordResetToken(
      user.id,
      currentPasswordHash,
      getPasswordResetTokenKey(),
    );
    const app = express();
    app.use(express.json());
    app.use(requestIdMiddleware);
    app.post("/reset-password", resetPasswordController);

    const server = createServer(app);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    context.after(async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
      });
    });

    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}/reset-password`;
    const sendRequest = (body: object) => fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const successResponse = await sendRequest({ token, newPassword: "NewPassword123" });
    const successBody = await successResponse.json() as { message?: string; requestId?: string };
    assert.equal(successResponse.status, 200);
    assert.equal(successBody.message, "Password has been reset.");
    assert.ok(successBody.requestId);

    const reusedTokenResponse = await sendRequest({ token, newPassword: "AnotherPassword123" });
    assert.equal(reusedTokenResponse.status, 400);
    const reusedTokenBody = await reusedTokenResponse.json() as { error?: { code?: string } };
    assert.equal(reusedTokenBody.error?.code, "BAD_REQUEST");

    const invalidBodyResponse = await sendRequest({ token, newPassword: "weak" });
    assert.equal(invalidBodyResponse.status, 422);
    const invalidBody = await invalidBodyResponse.json() as { error?: { code?: string } };
    assert.equal(invalidBody.error?.code, "VALIDATION_ERROR");
  });

  test("email changes require the current password and a live one-time confirmation token", async (context) => {
    const originalEmail = uniqueEmail();
    const requestedEmail = uniqueEmail();
    const expiredEmail = uniqueEmail();
    const takenEmail = uniqueEmail();
    const password = "StrongPass123";
    const registration = parseTalentRegistrationBody({
      firstName: "Ada",
      lastName: "Lovelace",
      email: originalEmail,
      password,
    });
    assert.equal(registration.success, true);
    if (!registration.success) return;

    const registered = await registerTalent(registration.data);
    context.after(async () => {
      await prisma.user.delete({ where: { id: registered.user.id } });
    });
    const registrationOutbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { userId: registered.user.id, recipient: originalEmail },
      orderBy: { createdAt: "desc" },
    });
    await verifyEmail({ token: getTokenFromEmailOutbox(registrationOutbox.encryptedPayload) });
    const otherUser = await prisma.user.create({
      data: { email: takenEmail, password: "unused-test-password", emailVerified: true },
      select: { id: true },
    });
    context.after(async () => {
      await prisma.user.delete({ where: { id: otherUser.id } });
    });

    await assert.rejects(
      requestEmailChange(registered.user.id, { newEmail: requestedEmail, currentPassword: "WrongPassword123" }),
      InvalidCurrentPasswordError,
    );
    await assert.rejects(
      requestEmailChange(registered.user.id, { newEmail: originalEmail, currentPassword: password }),
      EmailChangeUnchangedError,
    );
    await assert.rejects(
      requestEmailChange(registered.user.id, { newEmail: takenEmail, currentPassword: password }),
      EmailAlreadyRegisteredError,
    );
    assert.equal(await prisma.emailChangeRequest.count({ where: { userId: registered.user.id } }), 0);

    await requestEmailChange(registered.user.id, {
      newEmail: requestedEmail,
      currentPassword: password,
    });
    const pendingRequest = await prisma.emailChangeRequest.findUniqueOrThrow({
      where: { userId: registered.user.id },
    });
    const pendingEmail = await prisma.emailOutbox.findFirstOrThrow({
      where: { userId: registered.user.id, recipient: requestedEmail },
      orderBy: { createdAt: "desc" },
    });
    const token = getEmailChangeTokenFromOutbox(pendingEmail.encryptedPayload);
    assert.equal(pendingRequest.newEmail, requestedEmail);
    assert.equal(pendingRequest.tokenHash, createHash("sha256").update(token).digest("hex"));
    assert.ok(!pendingEmail.encryptedPayload?.includes(token));
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: registered.user.id } })).email,
      originalEmail,
    );

    await confirmEmailChange(token);
    const updatedUser = await prisma.user.findUniqueOrThrow({ where: { id: registered.user.id } });
    assert.equal(updatedUser.email, requestedEmail);
    assert.equal(updatedUser.emailVerified, true);
    assert.equal(await prisma.emailChangeRequest.findUnique({ where: { userId: registered.user.id } }), null);
    await assert.rejects(confirmEmailChange(token), InvalidEmailChangeTokenError);
    await assert.rejects(signIn({ email: originalEmail, password }), InvalidCredentialsError);
    assert.equal((await signIn({ email: requestedEmail, password })).user.email, requestedEmail);

    await requestEmailChange(registered.user.id, {
      newEmail: expiredEmail,
      currentPassword: password,
    });
    const expiredRequest = await prisma.emailChangeRequest.findUniqueOrThrow({
      where: { userId: registered.user.id },
    });
    const expiredOutbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { userId: registered.user.id, recipient: expiredEmail },
      orderBy: { createdAt: "desc" },
    });
    const expiredToken = getEmailChangeTokenFromOutbox(expiredOutbox.encryptedPayload);
    await prisma.emailChangeRequest.update({
      where: { userId: registered.user.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    await assert.rejects(confirmEmailChange(expiredToken), InvalidEmailChangeTokenError);
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: registered.user.id } })).email,
      requestedEmail,
    );
  });

  test("duplicate normalized email is rejected without creating a second account", async (context) => {
    const email = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    const first = parseTalentRegistrationBody({
      firstName: "Ada",
      lastName: "Lovelace",
      email: ` ${email.toUpperCase()} `,
      password: "StrongPass123",
    });
    const duplicate = parseTalentRegistrationBody({
      firstName: "Ada",
      lastName: "Lovelace",
      email: email.toUpperCase(),
      password: "StrongPass123",
    });
    assert.equal(first.success, true);
    assert.equal(duplicate.success, true);
    if (!first.success || !duplicate.success) return;

    await registerTalent(first.data);
    const verificationTokenCountBeforeDuplicate = await prisma.emailVerificationToken.count({
      where: { user: { email } },
    });
    const emailOutboxCountBeforeDuplicate = await prisma.emailOutbox.count({
      where: { recipient: email },
    });

    await assert.rejects(registerTalent(duplicate.data), EmailAlreadyRegisteredError);
    assert.equal(await prisma.user.count({ where: { email } }), 1);
    assert.equal(await prisma.session.count({ where: { user: { email } } }), 0);
    assert.equal(
      await prisma.emailVerificationToken.count({ where: { user: { email } } }),
      verificationTokenCountBeforeDuplicate,
    );
    assert.equal(
      await prisma.emailOutbox.count({ where: { recipient: email } }),
      emailOutboxCountBeforeDuplicate,
    );
  });

  test("email verification accepts valid tokens once and rejects expired or reused tokens", async (context) => {
    const validEmail = uniqueEmail();
    const expiredEmail = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email: { in: [validEmail, expiredEmail] } } });
    });

    const validRegistration = parseTalentRegistrationBody({
      firstName: "Valid",
      lastName: "Token",
      email: validEmail,
      password: "StrongPass123",
    });
    const expiredRegistration = parseTalentRegistrationBody({
      firstName: "Expired",
      lastName: "Token",
      email: expiredEmail,
      password: "StrongPass123",
    });
    assert.equal(validRegistration.success, true);
    assert.equal(expiredRegistration.success, true);
    if (!validRegistration.success || !expiredRegistration.success) return;

    const validAccount = await registerTalent(validRegistration.data);
    const validStoredData = await prisma.user.findUniqueOrThrow({
      where: { id: validAccount.user.id },
      include: { emailVerificationTokens: true, emailOutbox: true },
    });
    const validToken = getTokenFromEmailOutbox(validStoredData.emailOutbox[0].encryptedPayload);

    await verifyEmail({ token: validToken });
    const verifiedUser = await prisma.user.findUniqueOrThrow({
      where: { id: validAccount.user.id },
      include: { emailVerificationTokens: true },
    });
    assert.equal(verifiedUser.emailVerified, true);
    assert.ok(verifiedUser.emailVerificationTokens[0].usedAt instanceof Date);
    await assert.rejects(
      verifyEmail({ token: validToken }),
      InvalidEmailVerificationTokenError,
    );
1
    const expiredAccount = await registerTalent(expiredRegistration.data);
    const expiredStoredData = await prisma.user.findUniqueOrThrow({
      where: { id: expiredAccount.user.id },
      include: { emailVerificationTokens: true, emailOutbox: true },
    });
    const expiredToken = getTokenFromEmailOutbox(expiredStoredData.emailOutbox[0].encryptedPayload);
    await prisma.emailVerificationToken.update({
      where: { id: expiredStoredData.emailVerificationTokens[0].id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });

    await assert.rejects(
      verifyEmail({ token: expiredToken }),
      InvalidEmailVerificationTokenError,
    );
    const unverifiedUser = await prisma.user.findUniqueOrThrow({
      where: { id: expiredAccount.user.id },
    });
    assert.equal(unverifiedUser.emailVerified, false);
  });

  test("sign-in verifies passwords and reactivates inactive accounts after a successful login", async (context) => {
    const email = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    const input = parseTalentRegistrationBody({
      firstName: "Test",
      lastName: "User",
      email,
      password: "StrongPass123",
    });
    assert.equal(input.success, true);
    if (!input.success) return;

    const registered = await registerTalent(input.data);

    await assert.rejects(signIn({ email, password: "WrongPass123" }), InvalidCredentialsError);
    await assert.rejects(signIn({ email: uniqueEmail(), password: "WrongPass123" }), InvalidCredentialsError);
    await assert.rejects(signIn({ email, password: "StrongPass123" }), EmailNotVerifiedError);

    const accountWithVerificationToken = await prisma.user.findUniqueOrThrow({
      where: { id: registered.user.id },
      include: { emailVerificationTokens: true, emailOutbox: true },
    });
    const verificationToken = getTokenFromEmailOutbox(accountWithVerificationToken.emailOutbox[0].encryptedPayload);
    const preVerificationSessionToken = randomUUID();
    const preVerificationSession = await prisma.session.create({
      data: {
        userId: registered.user.id,
        token: createHash("sha256").update(preVerificationSessionToken).digest("hex"),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    assert.equal(await getSessionUser(preVerificationSessionToken), null);
    await verifyEmail({ token: verificationToken });
    const revokedPreVerificationSession = await prisma.session.findUniqueOrThrow({
      where: { id: preVerificationSession.id },
    });
    assert.ok(revokedPreVerificationSession.revokedAt instanceof Date);
    assert.equal(await getSessionUser(preVerificationSessionToken), null);

    const login = await signIn({ email, password: "StrongPass123" });
    assert.deepEqual(login.user, registered.user);
    const afterLogin = await prisma.user.findUniqueOrThrow({
      where: { id: registered.user.id },
      include: { sessions: true },
    });
    assert.equal(afterLogin.sessions.length, 2);
    assert.equal(afterLogin.sessions.filter((session: any) => session.revokedAt === null).length, 1);
    assert.ok(afterLogin.sessions.some((session: any) =>
      session.token === createHash("sha256").update(login.sessionToken).digest("hex"),
    ));

    assert.equal(await authService.deactivateAccount(registered.user.id), true);
    const sessionsBeforeFailedLogin = await prisma.session.count({
      where: { userId: registered.user.id },
    });
    await assert.rejects(signIn({ email, password: "WrongPass123" }), InvalidCredentialsError);
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: registered.user.id } })).isActive,
      false,
    );
    assert.equal(
      await prisma.session.count({ where: { userId: registered.user.id } }),
      sessionsBeforeFailedLogin,
    );

    const reactivatedLogin = await signIn({ email, password: "StrongPass123" });
    assert.deepEqual(reactivatedLogin.user, registered.user);
    const reactivatedUser = await prisma.user.findUniqueOrThrow({
      where: { id: registered.user.id },
      include: { sessions: true },
    });
    assert.equal(reactivatedUser.isActive, true);
    assert.equal(reactivatedUser.sessions.filter((session: any) => session.revokedAt === null).length, 1);
    assert.ok(reactivatedUser.sessions.some((session: any) =>
      session.token === createHash("sha256").update(reactivatedLogin.sessionToken).digest("hex"),
    ));
  });

  test("failed nested account/profile/verification creation leaves no partial records", async (context) => {
    const anchorEmail = uniqueEmail();
    const talentEmail = uniqueEmail();
    const talentFirstName = `Rollback-${randomUUID()}`;
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email: { in: [anchorEmail, talentEmail] } } });
    });

    const anchorInput = parseTalentRegistrationBody({
      firstName: "Anchor",
      lastName: "Session",
      email: anchorEmail,
      password: "StrongPass123",
    });
    assert.equal(anchorInput.success, true);
    if (!anchorInput.success) return;

    const anchor = await registerTalent(anchorInput.data);
    const anchorAccount = await prisma.user.findUniqueOrThrow({
      where: { id: anchor.user.id },
      include: { emailVerificationTokens: true },
    });
    const existingVerificationTokenHash = anchorAccount.emailVerificationTokens[0].tokenHash;
    const verificationTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await assert.rejects(createTalentAccount({
      firstName: talentFirstName,
      lastName: "Rollback",
      email: talentEmail,
      passwordHash: "test-hash",
      verificationTokenHash: existingVerificationTokenHash,
      verificationTokenExpiresAt,
      emailOutboxPayloadEncrypted: "encrypted-test-payload",
    }));
    assert.equal(await prisma.user.findUnique({ where: { email: talentEmail } }), null);
    assert.equal(await prisma.studentProfile.count({ where: { firstName: talentFirstName } }), 0);
    assert.equal(await prisma.session.count({ where: { user: { email: talentEmail } } }), 0);
    assert.equal(
      await prisma.emailOutbox.count({ where: { recipient: talentEmail } }),
      0,
    );
  });
}
