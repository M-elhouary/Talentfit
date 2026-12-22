import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import express from "express";
import { getSessionController } from "../src/modules/auth/session.controller.js";

test("guest session check returns 200 with a null user", async (context) => {
  const app = express();
  app.get("/api/v1/auth/session", getSessionController);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/session`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { user: null });
});
