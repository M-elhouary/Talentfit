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
