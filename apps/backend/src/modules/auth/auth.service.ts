import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import {
  createCompanyAccount,
  createLoginSession,
  createTalentAccount,
  consumeEmailVerificationToken,
  createPasswordResetEmailOutbox,
  findActiveVerifiedUserById,
  findActiveVerifiedUserForPasswordReset,
  findUserForSession,
  findUserForLogin,
  revokeSessionByTokenHash,
  updatePasswordIfCurrentHashMatches,
} from "./auth.repository.js";
import { EmailDeliveryConfigurationError, getEmailDeliveryConfig } from "../email/email-config.js";
import { createPasswordResetEmailPayload } from "../email/password-reset-email.js";
import { createVerificationEmailPayload } from "../email/verification-email.js";
import {
  createPasswordResetToken,
  getPasswordResetTokenKey,
  readPasswordResetTokenClaims,
  verifyPasswordResetToken,
} from "./password-reset-token.js";
import type {
  CompanyRegistrationInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  TalentRegistrationInput,
  VerifyEmailInput,
} from "./auth.schemas.js";

const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const emailVerificationTokenLifetimeMs = 24 * 60 * 60 * 1000;
const passwordHashBytes = 64;
const dummyPasswordSalt = "talentfit-invalid-login-salt";

export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super("An account with this email already exists.");
    this.name = "EmailAlreadyRegisteredError";
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super("Email or password is incorrect.");
    this.name = "InvalidCredentialsError";
  }
}

export class EmailNotVerifiedError extends Error {
  constructor() {
    super("Verify your email address before signing in.");
    this.name = "EmailNotVerifiedError";
  }
}

export class InvalidEmailVerificationTokenError extends Error {
  constructor() {
    super("The verification token is invalid, expired, or already used.");
    this.name = "InvalidEmailVerificationTokenError";
  }
}

export class InvalidPasswordResetTokenError extends Error {
  constructor() {
    super("The password reset token is invalid or expired.");
    this.name = "InvalidPasswordResetTokenError";
  }
}

function derivePasswordHash(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, passwordHashBytes, (error, derivedKey) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivedKey);
      }
    });
  });
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await derivePasswordHash(password, salt);
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password: string, encodedHash: string): Promise<boolean> {
  const [algorithm, salt, hashHex] = encodedHash.split("$");
  const isValidHash = algorithm === "scrypt"
    && typeof salt === "string"
    && salt.length > 0
    && typeof hashHex === "string"
    && /^[0-9a-f]{128}$/i.test(hashHex);
  const actualHash = await derivePasswordHash(password, isValidHash ? salt : dummyPasswordSalt);

  if (!isValidHash) {
    return false;
  }

  const expectedHash = Buffer.from(hashHex, "hex");
  return timingSafeEqual(actualHash, expectedHash);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function registerTalent(input: TalentRegistrationInput) {
  const verificationToken = randomBytes(32).toString("base64url");
  const emailConfig = getEmailDeliveryConfig(true);
  if (!emailConfig) {
    throw new EmailDeliveryConfigurationError("Email delivery is not configured.");
  }
  const emailOutboxPayloadEncrypted = createVerificationEmailPayload(verificationToken, emailConfig);
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await createTalentAccount({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash,
      verificationTokenHash: hashToken(verificationToken),
      verificationTokenExpiresAt: new Date(Date.now() + emailVerificationTokenLifetimeMs),
      emailOutboxPayloadEncrypted,
    });

    return { user };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}

export async function registerCompany(input: CompanyRegistrationInput) {
  const verificationToken = randomBytes(32).toString("base64url");
  const emailConfig = getEmailDeliveryConfig(true);
  if (!emailConfig) {
    throw new EmailDeliveryConfigurationError("Email delivery is not configured.");
  }
  const emailOutboxPayloadEncrypted = createVerificationEmailPayload(verificationToken, emailConfig);
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await createCompanyAccount({
      companyName: input.companyName,
      contactName: input.contactName,
      email: input.email,
      passwordHash,
      verificationTokenHash: hashToken(verificationToken),
      verificationTokenExpiresAt: new Date(Date.now() + emailVerificationTokenLifetimeMs),
      emailOutboxPayloadEncrypted,
    });

    return { user };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
  const emailConfig = getEmailDeliveryConfig(true);
  if (!emailConfig) {
    throw new EmailDeliveryConfigurationError("Email delivery is not configured.");
  }
  const passwordResetTokenKey = getPasswordResetTokenKey();
  const user = await findActiveVerifiedUserForPasswordReset(input.email);

  if (!user) {
    return;
  }

  const { token, expiresAt } = createPasswordResetToken(
    user.id,
    user.password,
    passwordResetTokenKey,
  );
  const encryptedPayload = createPasswordResetEmailPayload(token, emailConfig);

  await createPasswordResetEmailOutbox({
    userId: user.id,
    recipient: user.email,
    encryptedPayload,
    expiresAt,
  });
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const passwordResetTokenKey = getPasswordResetTokenKey();
  const tokenClaims = readPasswordResetTokenClaims(input.token, passwordResetTokenKey);
  if (!tokenClaims) {
    throw new InvalidPasswordResetTokenError();
  }

  const user = await findActiveVerifiedUserById(tokenClaims.userId);
  if (!user || !verifyPasswordResetToken(input.token, user.password, passwordResetTokenKey)) {
    throw new InvalidPasswordResetTokenError();
  }

  const newPasswordHash = await hashPassword(input.newPassword);
  const updated = await updatePasswordIfCurrentHashMatches({
    userId: user.id,
    currentPasswordHash: user.password,
    newPasswordHash,
  });
  if (!updated) {
    throw new InvalidPasswordResetTokenError();
  }
}

export async function signIn(input: LoginInput) {
  const user = await findUserForLogin(input.email);
  const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? "");

  if (!user || !user.isActive || !passwordMatches) {
    throw new InvalidCredentialsError();
  }
  if (!user.emailVerified) {
    throw new EmailNotVerifiedError();
  }

  const sessionToken = randomBytes(32).toString("base64url");
  const sessionCreated = await createLoginSession(
    user.id,
    hashToken(sessionToken),
    new Date(Date.now() + sessionLifetimeMs),
  );

  if (!sessionCreated) {
    throw new InvalidCredentialsError();
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    sessionToken,
  };
}

export async function verifyEmail(input: VerifyEmailInput): Promise<void> {
  const consumed = await consumeEmailVerificationToken(hashToken(input.token), new Date());
  if (!consumed) {
    throw new InvalidEmailVerificationTokenError();
  }
}

export async function signOut(sessionToken: string | undefined): Promise<void> {
  if (!sessionToken) {
    return;
  }

  await revokeSessionByTokenHash(hashToken(sessionToken));
}

export async function getSessionUser(sessionToken: string | undefined) {
  if (!sessionToken) {
    return null;
  }

  const user = await findUserForSession(hashToken(sessionToken), new Date());
  if (!user || !user.isActive || !user.emailVerified) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}
