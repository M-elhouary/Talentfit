import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import express from "express";
import { uploadProfileFile } from "../src/modules/talent/profile-media.upload.js";
import {
  canDownloadTalentResume,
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

test("resume download authorization allows owners, admins, and accepted Talent friends", () => {
  const profileUserId = randomUUID();
  const friendId = randomUUID();

  assert.equal(canDownloadTalentResume(profileUserId, { id: profileUserId, role: "TALENT" }, false), true);
  assert.equal(canDownloadTalentResume(profileUserId, { id: randomUUID(), role: "ADMIN" }, false), true);
  assert.equal(canDownloadTalentResume(profileUserId, { id: friendId, role: "TALENT" }, true), true);
  assert.equal(canDownloadTalentResume(profileUserId, { id: friendId, role: "TALENT" }, false), false);
});

test("multipart upload rejects unbounded text fields but accepts the file field", async () => {
  const app = express();
  app.post("/upload", uploadProfileFile, (req, res) => {
    res.status(req.file ? 204 : 422).end();
  });

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const formWithField = new FormData();
    formWithField.append("file", new Blob(["%PDF-1.7"], { type: "application/pdf" }), "resume.pdf");
    formWithField.append("extra", "unbounded");
    const rejected = await fetch(`http://127.0.0.1:${address.port}/upload`, {
      method: "POST",
      body: formWithField,
    });
    assert.equal(rejected.status, 422);

    const fileOnly = new FormData();
    fileOnly.append("file", new Blob(["%PDF-1.7"], { type: "application/pdf" }), "resume.pdf");
    const accepted = await fetch(`http://127.0.0.1:${address.port}/upload`, {
      method: "POST",
      body: fileOnly,
    });
    assert.equal(accepted.status, 204);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
