import { createClient } from "redis";
import type { Store } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { createAuthRateLimit } from "./auth-rate-limit-policy.js";
const redisClient = createClient({
  url: process.env.REDIS_URL,
  socket: { connectTimeout: 1000, reconnectStrategy: false },
});

let redisConnection: Promise<void> | undefined;

redisClient.on("error", (error) => {
  console.error("Authentication rate-limit Redis error:", {
    errorName: error instanceof Error ? error.name : "UnknownError",
  });
});

async function sendRedisCommand(...args: string[]): Promise<string | number | boolean | (string | number | boolean)[]> {
  if (!redisClient.isOpen) {
    redisConnection ??= redisClient.connect()
      .then(() => undefined)
      .finally(() => {
        redisConnection = undefined;
      });
    await redisConnection;
  }

  return redisClient.sendCommand(args);
}

export const authRateLimit = createAuthRateLimit(new RedisStore({
  prefix: "talentfit:auth-rate-limit:",
  sendCommand: sendRedisCommand,
}));

export async function closeAuthRateLimitRedisClient(): Promise<void> {
  if (redisConnection) {
    await redisConnection.catch(() => undefined);
  }
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
}
