import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createPasswordResetToken,
  getPasswordResetTokenKey,
  PasswordResetTokenConfigurationError,
  verifyPasswordResetToken,
} from "../src/modules/auth/password-reset-token.js";

test("password reset tokens are signed, expire, and bind to the current password hash", () => {
  const key = Buffer.alloc(32, 9);
  const now = new Date("2026-01-01T00:00:00.000Z");
  const { token, expiresAt } = createPasswordResetToken("user-id", "stored-password-hash", key, now);

  const encodedClaims = token.split(".")[0] ?? "";
  assert.ok(!Buffer.from(encodedClaims, "base64url").toString("utf8").includes("stored-password-hash"));
  assert.equal(expiresAt.getTime(), now.getTime() + 30 * 60 * 1000);
  assert.deepEqual(
    verifyPasswordResetToken(token, "stored-password-hash", key, now),
    { userId: "user-id", expiresAt },
  );
  assert.equal(verifyPasswordResetToken(token, "changed-password-hash", key, now), null);
  assert.equal(
    verifyPasswordResetToken(token, "stored-password-hash", key, expiresAt),
    null,
  );
  assert.equal(
    verifyPasswordResetToken(`${token.slice(0, -1)}x`, "stored-password-hash", key, now),
    null,
  );
});

test("password reset tokens can bind to an account without a password", () => {
  const key = Buffer.alloc(32, 4);
  const { token } = createPasswordResetToken("google-user", null, key);

  assert.equal(verifyPasswordResetToken(token, null, key)?.userId, "google-user");
  assert.equal(verifyPasswordResetToken(token, "new-password-hash", key), null);
});

test("password reset token key requires a 32-byte hexadecimal secret", () => {
  assert.equal(getPasswordResetTokenKey("a".repeat(64)).length, 32);
  assert.throws(
    () => getPasswordResetTokenKey("invalid"),
    PasswordResetTokenConfigurationError,
  );
});
