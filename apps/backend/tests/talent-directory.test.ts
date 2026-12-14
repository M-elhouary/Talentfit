import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import express from "express";
import { talentDirectoryRouter } from "../src/modules/talent/directory.routes.js";
import { parseTalentDirectoryQuery } from "../src/modules/talent/directory.schemas.js";

test("directory query parser normalizes valid parameters", () => {
  const cursor = randomUUID();
  assert.deepEqual(parseTalentDirectoryQuery({
    q: "  backend  ",
    availability: "open",
    limit: "10",
    cursor,
    view: "grid",
  }), {
    success: true,
    data: {
      q: "backend",
      availability: "open",
      sort: null,
      limit: 10,
      cursor,
    },
  });
});

test("directory query parser applies defaults and rejects unsupported values", () => {
  assert.deepEqual(parseTalentDirectoryQuery({}), {
    success: true,
    data: { q: "", availability: null, sort: null, limit: 30, cursor: null },
  });
  for (const sort of ["newest", "oldest", "name_asc", "name_desc"] as const) {
    assert.deepEqual(parseTalentDirectoryQuery({ sort }), {
      success: true,
      data: { q: "", availability: null, sort, limit: 30, cursor: null },
    });
  }

  for (const query of [
    { q: "x".repeat(121) },
    { q: ["backend"] },
    { availability: "available" },
    { sort: "random" },
    { limit: "0" },
    { limit: "51" },
    { cursor: "not-a-uuid" },
    { view: "table" },
    { unknown: "value" },
  ]) {
    assert.equal(parseTalentDirectoryQuery(query).success, false);
  }
});

async function requestDirectory(role?: "TALENT" | "ADMIN", path = "/directory") {
  const app = express();
  if (role) {
    app.use((req, _res, next) => {
      req.user = { id: randomUUID(), email: "directory-test@example.test", role };
      next();
    });
  }
  app.use("/", talentDirectoryRouter);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    return await fetch(`http://127.0.0.1:${address.port}${path}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("directory route requires a Talent and validates query parameters", async () => {
  const unauthenticated = await requestDirectory();
  assert.equal(unauthenticated.status, 401);

  const admin = await requestDirectory("ADMIN");
  assert.equal(admin.status, 403);

  const invalidQuery = await requestDirectory("TALENT", "/directory?availability=unknown");
  assert.equal(invalidQuery.status, 422);
  assert.equal(invalidQuery.headers.get("cache-control"), "private, no-store");
  const body = await invalidQuery.json() as { error?: { code?: string } };
  assert.equal(body.error?.code, "VALIDATION_ERROR");
});
