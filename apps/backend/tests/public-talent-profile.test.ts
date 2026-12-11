import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import express from "express";
import { publicTalentProfileRouter } from "../src/modules/talent/public-profile.routes.js";
import { toPublicTalentProfileResponse } from "../src/modules/talent/public-profile.service.js";

test("public profile response contains only page fields and normalizes values", () => {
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
  };

  assert.deepEqual(toPublicTalentProfileResponse(profile), {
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
  });
});

async function requestPublicProfile(role?: "TALENT" | "ADMIN", userId: string = randomUUID()) {
  const app = express();
  if (role) {
    app.use((req, _res, next) => {
      req.user = { id: randomUUID(), email: "public-profile-test@example.test", role };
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

test("public profile endpoint requires a Talent and validates profile IDs", async () => {
  const unauthenticated = await requestPublicProfile();
  assert.equal(unauthenticated.status, 401);

  const admin = await requestPublicProfile("ADMIN");
  assert.equal(admin.status, 403);

  const invalidId = await requestPublicProfile("TALENT", "not-a-uuid");
  assert.equal(invalidId.status, 422);
  assert.equal(invalidId.headers.get("cache-control"), "private, no-store");
  const body = await invalidId.json() as { error?: { code?: string } };
  assert.equal(body.error?.code, "VALIDATION_ERROR");
});
