import { createHash, randomBytes, scrypt } from "node:crypto";
import { createCompanyAccount, createTalentAccount } from "./auth.repository.js";
import type { CompanyRegistrationInput, TalentRegistrationInput } from "./auth.schemas.js";

const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const passwordHashBytes = 64;

export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super("An account with this email already exists.");
    this.name = "EmailAlreadyRegisteredError";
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

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function registerTalent(input: TalentRegistrationInput) {
  const sessionToken = randomBytes(32).toString("base64url");
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await createTalentAccount({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash,
      sessionTokenHash: hashSessionToken(sessionToken),
      sessionExpiresAt: new Date(Date.now() + sessionLifetimeMs),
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
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await createCompanyAccount({
      companyName: input.companyName,
      contactName: input.contactName,
      email: input.email,
      passwordHash,
      sessionTokenHash: hashSessionToken(sessionToken),
      sessionExpiresAt: new Date(Date.now() + sessionLifetimeMs),
    });

    return { user, sessionToken };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}
