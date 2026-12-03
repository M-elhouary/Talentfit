import assert from "node:assert/strict";
import { test } from "node:test";
import { encryptEmailPayload } from "../src/modules/email/email-outbox-crypto.js";
import { getEmailMessageContent } from "../src/modules/email/email-outbox-content.js";

const encryptionKey = Buffer.alloc(32, 7);

test("email worker content supports legacy verification emails", () => {
  const encryptedPayload = encryptEmailPayload(
    JSON.stringify({ verificationUrl: "https://talentfit.example.test/verify-email?token=verify-token" }),
    encryptionKey,
  );

  const content = getEmailMessageContent(encryptedPayload, encryptionKey);

  assert.equal(content.subject, "Verify your Talentfit email address");
  assert.match(content.text, /verify-token/);
});

test("email worker content supports password reset emails", () => {
  const encryptedPayload = encryptEmailPayload(
    JSON.stringify({
      type: "PASSWORD_RESET",
      resetUrl: "https://talentfit.example.test/reset-password?token=reset-token",
    }),
    encryptionKey,
  );

  const content = getEmailMessageContent(encryptedPayload, encryptionKey);

  assert.equal(content.subject, "Reset your Talentfit password");
  assert.match(content.text, /reset-token/);
  assert.match(content.text, /30 minutes/);
});

test("email worker rejects unsafe reset URLs", () => {
  const encryptedPayload = encryptEmailPayload(
    JSON.stringify({ type: "PASSWORD_RESET", resetUrl: "javascript:alert(1)" }),
    encryptionKey,
  );

  assert.throws(() => getEmailMessageContent(encryptedPayload, encryptionKey));
});
