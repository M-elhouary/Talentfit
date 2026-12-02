import type { EmailDeliveryConfig } from "./email-config.js";
import { encryptEmailPayload } from "./email-outbox-crypto.js";

export function createPasswordResetEmailPayload(
  token: string,
  config: EmailDeliveryConfig,
): string {
  const resetUrl = new URL("/reset-password", config.appPublicUrl);
  resetUrl.searchParams.set("token", token);

  return encryptEmailPayload(
    JSON.stringify({
      type: "PASSWORD_RESET",
      resetUrl: resetUrl.toString(),
    }),
    config.outboxEncryptionKey,
  );
}
