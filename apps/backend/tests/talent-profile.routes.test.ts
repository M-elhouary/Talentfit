import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import express from "express";
import { talentProfileRouter } from "../src/modules/talent/profile.routes.js";

test("talent profile GET and PUT require an authenticated Talent", async () => {
  const app = express();
  app.use("/api/v1/talent", talentProfileRouter);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    for (const method of ["GET", "PUT"] as const) {
      const response: globalThis.Response = await globalThis.fetch(`http://127.0.0.1:${address.port}/api/v1/talent/profile`, {
        method,
        ...(method === "PUT"
          ? { headers: { "Content-Type": "application/json" }, body: "{}" }
          : {}),
      });

      assert.equal(response.status, 401);
      const body = await response.json() as { error?: { code?: string } };
      assert.equal(body.error?.code, "UNAUTHENTICATED");
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
