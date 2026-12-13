import type { EmailDeliveryConfig } from "./email-config.js";
import { encryptEmailPayload } from "./email-outbox-crypto.js";

export function createVerificationEmailPayload(
  token: string,
  config: EmailDeliveryConfig,
): string {
  const verificationUrl = new URL("/verify-email", config.appPublicUrl);
  verificationUrl.searchParams.set("token", token);

  return encryptEmailPayload(
    JSON.stringify({ verificationUrl: verificationUrl.toString() }),
    config.outboxEncryptionKey,
  );
}

export function createEmailChangeEmailPayload(
  token: string,
  config: EmailDeliveryConfig,
): string {
  const verificationUrl = new URL("/verify-email", config.appPublicUrl);
  verificationUrl.searchParams.set("token", token);
  verificationUrl.searchParams.set("purpose", "email-change");

  return encryptEmailPayload(
    JSON.stringify({
      type: "EMAIL_CHANGE",
      verificationUrl: verificationUrl.toString(),
    }),
    config.outboxEncryptionKey,
  );
}
