import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const initializationVectorBytes = 12;

export function encryptEmailPayload(payload: string, key: Buffer): string {
  if (key.length !== 32) {
    throw new Error("Email outbox encryption key must be 32 bytes.");
  }

  const initializationVector = randomBytes(initializationVectorBytes);
  const cipher = createCipheriv("aes-256-gcm", key, initializationVector);
  const ciphertext = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);

  return [
    "v1",
    initializationVector.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptEmailPayload(encryptedPayload: string, key: Buffer): string {
  if (key.length !== 32) {
    throw new Error("Email outbox encryption key must be 32 bytes.");
  }

  const [version, initializationVectorEncoded, authTagEncoded, ciphertextEncoded, ...extra] =
    encryptedPayload.split(".");
  if (
    version !== "v1"
    || !initializationVectorEncoded
    || !authTagEncoded
    || !ciphertextEncoded
    || extra.length > 0
  ) {
    throw new Error("Email outbox payload has an invalid format.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(initializationVectorEncoded, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(authTagEncoded, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextEncoded, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
