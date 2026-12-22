import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import express from "express";
import { publicTalentProfileRouter } from "../src/modules/talent/public-profile.routes.js";
import {
  getPublicResumeStatus,
  toPublicTalentProfileResponse,
} from "../src/modules/talent/public-profile.service.js";

test("public profile response contains page fields and normalizes values", () => {
  const profile = {
    userId: randomUUID(),
    firstName: " Ada ",
    lastName: " Lovelace ",
    professionalTitle: " Engineer ",
    availability: "open",
    location: " London ",
    bio: " About Ada ",
    skills: ["TypeScript", "  ", " PostgreSQL "],
    experience: " Senior ",
    education: " University ",
    githubUrl: " https://github.com/ada ",
    linkedinUrl: null,
    avatarPath: null,
    resumePath: null,
  };

  assert.deepEqual(toPublicTalentProfileResponse(profile, "missing"), {
    name: "Ada Lovelace",
    title: "Engineer",
    availability: "Open to Work",
    location: "London",
    about: "About Ada",
    skills: ["TypeScript", "PostgreSQL"],
    experience: "Senior",
    education: "University",
    github: "https://github.com/ada",
    avatarUrl: null,
    resumeStatus: "missing",
  });
});

test("public resume status reflects existence only for viewers allowed to download", () => {
  const profileUserId = randomUUID();
  const friendId = randomUUID();
  const otherViewerId = randomUUID();

  assert.equal(getPublicResumeStatus(profileUserId, profileUserId, false, false), "missing");
  assert.equal(getPublicResumeStatus(profileUserId, profileUserId, true, false), "available");
  assert.equal(getPublicResumeStatus(profileUserId, friendId, false, true), "missing");
  assert.equal(getPublicResumeStatus(profileUserId, friendId, true, true), "available");
  assert.equal(getPublicResumeStatus(profileUserId, otherViewerId, false, false), "restricted");
  assert.equal(getPublicResumeStatus(profileUserId, otherViewerId, true, false), "restricted");
});

async function requestPublicProfile(authenticated = false, userId: string = randomUUID()) {
  const app = express();
  if (authenticated) {
    app.use((req, _res, next) => {
      req.user = { id: randomUUID(), email: "public-profile-test@example.test" };
      next();
    });
  }
  app.use("/api/v1/talent", publicTalentProfileRouter);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    return await fetch(`http://127.0.0.1:${address.port}/api/v1/talent/profiles/${userId}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("public profile endpoint requires authentication and validates profile IDs", async () => {
  const unauthenticated = await requestPublicProfile();
  assert.equal(unauthenticated.status, 401);

  const invalidId = await requestPublicProfile(true, "not-a-uuid");
  assert.equal(invalidId.status, 422);
  assert.equal(invalidId.headers.get("cache-control"), "private, no-store");
  const body = await invalidId.json() as { error?: { code?: string } };
  assert.equal(body.error?.code, "VALIDATION_ERROR");
});
