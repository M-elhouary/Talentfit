import assert from "node:assert/strict";
import { test } from "node:test";
import { getEmailDeliveryConfig } from "../src/modules/email/email-config.js";
import { decryptEmailPayload, encryptEmailPayload } from "../src/modules/email/email-outbox-crypto.js";

test("email outbox payload is encrypted and decrypts with its key", () => {
  const key = Buffer.alloc(32, 7);
  const payload = JSON.stringify({ verificationUrl: "https://talentfit.example.test/verify-email?token=secret" });
  const encrypted = encryptEmailPayload(payload, key);

  assert.notEqual(encrypted, payload);
  assert.ok(!encrypted.includes("secret"));
  assert.equal(decryptEmailPayload(encrypted, key), payload);
});

test("email outbox payload rejects tampering and incorrect keys", () => {
  const encrypted = encryptEmailPayload("verification payload", Buffer.alloc(32, 7));
  const [version, iv, tag, ciphertext] = encrypted.split(".");

  assert.throws(
    () => decryptEmailPayload(`${version}.${iv}.${tag}.${ciphertext}x`, Buffer.alloc(32, 7)),
  );
  assert.throws(() => decryptEmailPayload(encrypted, Buffer.alloc(32, 8)));
});

test("SMTP defaults do not enable the worker without an SMTP host", () => {
  const keys = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_SECURE",
    "SMTP_USER",
    "SMTP_PASS",
    "EMAIL_FROM",
    "APP_PUBLIC_URL",
    "EMAIL_OUTBOX_ENCRYPTION_KEY",
  ] as const;
  const previousValues = new Map(keys.map(key => [key, process.env[key]]));

  try {
    for (const key of keys) {
      delete process.env[key];
    }
    process.env.SMTP_PORT = "587";
    process.env.SMTP_SECURE = "false";

    assert.equal(getEmailDeliveryConfig(), null);
  } finally {
    for (const key of keys) {
      const previousValue = previousValues.get(key);
      if (previousValue === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previousValue;
      }
    }
  }
});
