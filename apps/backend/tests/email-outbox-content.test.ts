import assert from "node:assert/strict";
import { test } from "node:test";
import { decryptEmailPayload, encryptEmailPayload } from "../src/modules/email/email-outbox-crypto.js";
import { getEmailMessageContent } from "../src/modules/email/email-outbox-content.js";
import { createEmailChangeEmailPayload } from "../src/modules/email/verification-email.js";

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

test("email worker content supports email-change confirmations", () => {
  const encryptedPayload = createEmailChangeEmailPayload("email-token", {
    smtpHost: "smtp.example.test",
    smtpPort: 1025,
    smtpSecure: false,
    from: "Talentfit <no-reply@example.test>",
    appPublicUrl: "https://talentfit.example.test",
    outboxEncryptionKey: encryptionKey,
  });

  const content = getEmailMessageContent(encryptedPayload, encryptionKey);
  const payload = JSON.parse(decryptEmailPayload(encryptedPayload, encryptionKey)) as {
    type: string;
    verificationUrl: string;
  };

  assert.equal(payload.type, "EMAIL_CHANGE");
  assert.equal(new URL(payload.verificationUrl).searchParams.get("purpose"), "email-change");
  assert.equal(content.subject, "Confirm your Talentfit email change");
  assert.match(content.text, /email-token/);
  assert.match(content.text, /24 hours/);
});

test("email worker rejects unsafe reset URLs", () => {
  const encryptedPayload = encryptEmailPayload(
    JSON.stringify({ type: "PASSWORD_RESET", resetUrl: "javascript:alert(1)" }),
    encryptionKey,
  );

  assert.throws(() => getEmailMessageContent(encryptedPayload, encryptionKey));
});
