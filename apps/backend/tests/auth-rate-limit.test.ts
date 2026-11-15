import assert from "node:assert/strict";
import { once } from "node:events";
import { request as httpRequest, createServer, type Server } from "node:http";
import { test } from "node:test";
import express from "express";
import { MemoryStore } from "express-rate-limit";
import { getTrustedProxyCidrs } from "../src/config/env.js";
import { createAuthRateLimit } from "../src/middleware/auth-rate-limit-policy.js";
import { requestIdMiddleware } from "../src/middleware/request-id.js";

async function startRateLimitedServer(): Promise<{ server: Server; store: MemoryStore; url: string }> {
  const store = new MemoryStore();
  const app = express();
  app.set("trust proxy", getTrustedProxyCidrs("10.0.0.0/8"));
  app.use(requestIdMiddleware);
  app.post("/limited", createAuthRateLimit(store), (_req, res) => {
    res.status(204).end();
  });

  const server = createServer(app);
  server.listen(0, "0.0.0.0");
  await once(server, "listening");

  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return { server, store, url: `http://127.0.0.1:${address.port}/limited` };
}

async function closeServer(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
}

async function post(url: string, clientIp?: string): Promise<Response> {
  const headers = clientIp ? { "X-Forwarded-For": clientIp } : undefined;
  return fetch(url, { method: "POST", headers });
}

async function postFromAddress(url: string, localAddress: string): Promise<number> {
  const target = new URL(url);
  return new Promise((resolve, reject) => {
    const request = httpRequest({
      hostname: target.hostname,
      port: Number(target.port),
      path: target.pathname,
      method: "POST",
      localAddress,
    }, (response) => {
      response.resume();
      response.on("end", () => resolve(response.statusCode ?? 0));
    });
    request.on("error", reject);
    request.end();
  });
}

test("auth limiter permits requests up to the limit and returns RATE_LIMITED on the next request", async (context) => {
  const { server, store, url } = await startRateLimitedServer();
  context.after(async () => {
    await closeServer(server);
    store.shutdown();
  });

  for (let requestNumber = 0; requestNumber < 10; requestNumber += 1) {
    const response = await post(url);
    assert.equal(response.status, 204, `request ${requestNumber + 1} should be allowed`);
  }

  const limitedResponse = await post(url);
  assert.equal(limitedResponse.status, 429);
  assert.ok(limitedResponse.headers.get("x-request-id"));
  assert.deepEqual(await limitedResponse.json(), {
    error: {
      code: "RATE_LIMITED",
      message: "Too many authentication requests. Please try again later.",
      requestId: limitedResponse.headers.get("x-request-id"),
    },
  });
});

test("auth limiter tracks distinct client IPs independently", async (context) => {
  const { server, store, url } = await startRateLimitedServer();
  context.after(async () => {
    await closeServer(server);
    store.shutdown();
  });

  for (let requestNumber = 0; requestNumber < 10; requestNumber += 1) {
    assert.equal(await postFromAddress(url, "127.0.0.1"), 204);
  }

  assert.equal(await postFromAddress(url, "127.0.0.2"), 204);
});

test("untrusted X-Forwarded-For values cannot change the client rate-limit key", async (context) => {
  const { server, store, url } = await startRateLimitedServer();
  context.after(async () => {
    await closeServer(server);
    store.shutdown();
  });

  for (let requestNumber = 0; requestNumber < 10; requestNumber += 1) {
    const spoofedIp = `198.51.100.${requestNumber + 1}`;
    const response = await post(url, spoofedIp);
    assert.equal(response.status, 204);
  }

  const changedSpoofedIp = await post(url, "203.0.113.200");
  assert.equal(changedSpoofedIp.status, 429);
  const body = await changedSpoofedIp.json() as { error: { code: string } };
  assert.equal(body.error.code, "RATE_LIMITED");
});
