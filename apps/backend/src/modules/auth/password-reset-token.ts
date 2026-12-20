import { createHmac, timingSafeEqual } from "node:crypto";

const passwordResetTokenLifetimeMs = 30 * 60 * 1000;

type PasswordResetTokenClaims = {
  version: 1;
  userId: string;
  expiresAt: number;
  passwordFingerprint: string;
};

export class PasswordResetTokenConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PasswordResetTokenConfigurationError";
  }
}

export function getPasswordResetTokenKey(value = process.env.PASSWORD_RESET_TOKEN_SECRET): Buffer {
  const secret = value?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/i.test(secret)) {
    throw new PasswordResetTokenConfigurationError(
      "PASSWORD_RESET_TOKEN_SECRET must be a 32-byte hexadecimal key.",
    );
  }

  return Buffer.from(secret, "hex");
}

function getPasswordFingerprint(passwordHash: string | null, key: Buffer): Buffer {
  const hmac = createHmac("sha256", key)
    .update("talentfit:password-reset-password:v1\0")
    .update(passwordHash ?? "\0password-not-set");
  return hmac.digest();
}

function getTokenSignature(encodedClaims: string, key: Buffer): Buffer {
  return createHmac("sha256", key)
    .update("talentfit:password-reset-token:v1\0")
    .update(encodedClaims)
    .digest();
}

export function createPasswordResetToken(
  userId: string,
  passwordHash: string | null,
  key: Buffer,
  now = new Date(),
): { token: string; expiresAt: Date } {
  if (key.length !== 32) {
    throw new PasswordResetTokenConfigurationError("Password reset token key must be 32 bytes.");
  }

  const expiresAt = new Date(now.getTime() + passwordResetTokenLifetimeMs);
  const claims: PasswordResetTokenClaims = {
    version: 1,
    userId,
    expiresAt: expiresAt.getTime(),
    passwordFingerprint: getPasswordFingerprint(passwordHash, key).toString("base64url"),
  };
  const encodedClaims = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = getTokenSignature(encodedClaims, key).toString("base64url");

  return { token: `${encodedClaims}.${signature}`, expiresAt };
}

export function readPasswordResetTokenClaims(
  token: string,
  key: Buffer,
  now = new Date(),
): { userId: string; expiresAt: Date; passwordFingerprint: string } | null {
  if (key.length !== 32 || token.length > 4096) {
    return null;
  }

  const [encodedClaims, encodedSignature, ...extra] = token.split(".");
  if (!encodedClaims || !encodedSignature || extra.length > 0) {
    return null;
  }

  const actualSignature = Buffer.from(encodedSignature, "base64url");
  const expectedSignature = getTokenSignature(encodedClaims, key);
  if (
    actualSignature.length !== expectedSignature.length
    || !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  let claims: unknown;
  try {
    claims = JSON.parse(Buffer.from(encodedClaims, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (
    typeof claims !== "object"
    || claims === null
    || !("version" in claims)
    || claims.version !== 1
    || !("userId" in claims)
    || typeof claims.userId !== "string"
    || claims.userId.length === 0
    || !("expiresAt" in claims)
    || typeof claims.expiresAt !== "number"
    || !Number.isSafeInteger(claims.expiresAt)
    || claims.expiresAt <= now.getTime()
    || !("passwordFingerprint" in claims)
    || typeof claims.passwordFingerprint !== "string"
  ) {
    return null;
  }

  const fingerprint = Buffer.from(claims.passwordFingerprint, "base64url");
  if (fingerprint.length !== 32) {
    return null;
  }

  return {
    userId: claims.userId,
    expiresAt: new Date(claims.expiresAt),
    passwordFingerprint: claims.passwordFingerprint,
  };
}

export function verifyPasswordResetToken(
  token: string,
  passwordHash: string | null,
  key: Buffer,
  now = new Date(),
): { userId: string; expiresAt: Date } | null {
  const claims = readPasswordResetTokenClaims(token, key, now);
  if (!claims) {
    return null;
  }

  const actualFingerprint = Buffer.from(claims.passwordFingerprint, "base64url");
  const expectedFingerprint = getPasswordFingerprint(passwordHash, key);
  if (
    actualFingerprint.length !== expectedFingerprint.length
    || !timingSafeEqual(actualFingerprint, expectedFingerprint)
  ) {
    return null;
  }

  return {
    userId: claims.userId,
    expiresAt: claims.expiresAt,
  };
}
