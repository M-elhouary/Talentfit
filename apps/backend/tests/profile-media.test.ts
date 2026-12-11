import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import {
  getTalentResume,
  ProfileMediaForbiddenError,
  ProfileMediaValidationError,
  validateProfileFile,
} from "../src/modules/talent/profile-media.service.js";

test("avatar validation requires a supported image MIME type and matching signature", () => {
  assert.equal(validateProfileFile({
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
    mimetype: "image/jpeg",
    size: 4,
  }, "avatar"), "jpg");

  assert.throws(() => validateProfileFile({
    buffer: Buffer.from("%PDF-1.7"),
    mimetype: "image/png",
    size: 8,
  }, "avatar"), ProfileMediaValidationError);
});

test("resume validation requires the PDF MIME type and PDF file signature", () => {
  assert.equal(validateProfileFile({
    buffer: Buffer.from("%PDF-1.7"),
    mimetype: "application/pdf",
    size: 8,
  }, "resume"), "pdf");

  assert.throws(() => validateProfileFile({
    buffer: Buffer.from("%PDF-1.7"),
    mimetype: "application/octet-stream",
    size: 8,
  }, "resume"), ProfileMediaValidationError);
  assert.throws(() => validateProfileFile({
    buffer: Buffer.from("not a PDF"),
    mimetype: "application/pdf",
    size: 9,
  }, "resume"), ProfileMediaValidationError);
});

test("media validation rejects uploads above the configured size limit", () => {
  const buffer = Buffer.alloc(5 * 1024 * 1024 + 1);
  assert.throws(() => validateProfileFile({
    buffer,
    mimetype: "application/pdf",
    size: buffer.length,
  }, "resume"), ProfileMediaValidationError);
});

test("resume downloads are limited to the owner or an admin", async () => {
  await assert.rejects(
    getTalentResume(randomUUID(), { id: randomUUID(), role: "TALENT" }),
    ProfileMediaForbiddenError,
  );
});
