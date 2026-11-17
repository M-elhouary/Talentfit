import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import {
  createCompanyAccount,
  createLoginSession,
  createTalentAccount,
  consumeEmailVerificationToken,
  findUserForSession,
  findUserForLogin,
  revokeSessionByTokenHash,
} from "./auth.repository.js";
import { EmailDeliveryConfigurationError, getEmailDeliveryConfig } from "../email/email-config.js";
import { createVerificationEmailPayload } from "../email/verification-email.js";
import type { CompanyRegistrationInput, LoginInput, TalentRegistrationInput, VerifyEmailInput } from "./auth.schemas.js";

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

export class InvalidEmailVerificationTokenError extends Error {
  constructor() {
    super("The verification token is invalid, expired, or already used.");
    this.name = "InvalidEmailVerificationTokenError";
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
  const sessionToken = randomBytes(32).toString("base64url");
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
      sessionTokenHash: hashToken(sessionToken),
      sessionExpiresAt: new Date(Date.now() + sessionLifetimeMs),
      verificationTokenHash: hashToken(verificationToken),
      verificationTokenExpiresAt: new Date(Date.now() + emailVerificationTokenLifetimeMs),
      emailOutboxPayloadEncrypted,
    });

    return { user, sessionToken };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}

export async function registerCompany(input: CompanyRegistrationInput) {
  const sessionToken = randomBytes(32).toString("base64url");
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
      sessionTokenHash: hashToken(sessionToken),
      sessionExpiresAt: new Date(Date.now() + sessionLifetimeMs),
      verificationTokenHash: hashToken(verificationToken),
      verificationTokenExpiresAt: new Date(Date.now() + emailVerificationTokenLifetimeMs),
      emailOutboxPayloadEncrypted,
    });

    return { user, sessionToken };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}

export async function signIn(input: LoginInput) {
  const user = await findUserForLogin(input.email);
  const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? "");

  if (!user || !user.isActive || !passwordMatches) {
    throw new InvalidCredentialsError();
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
  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}
