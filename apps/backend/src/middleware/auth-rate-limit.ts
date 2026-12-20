import { createClient } from "redis";
import { RedisStore } from "rate-limit-redis";
import { createAuthRateLimit } from "./auth-rate-limit-policy.js";

const redisClient = createClient({
  url: process.env.REDIS_URL,
  socket: { connectTimeout: 1000, reconnectStrategy: false },
});

const googleOAuthStatePrefix = "talentfit:auth:google-oauth-state:";
const googleOAuthStateLifetimeSeconds = 600;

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

export async function storeGoogleOAuthState(state: string, value: string): Promise<void> {
  const result = await sendRedisCommand(
    "SET",
    `${googleOAuthStatePrefix}${state}`,
    value,
    "EX",
    String(googleOAuthStateLifetimeSeconds),
    "NX",
  );
  if (result !== "OK") {
    throw new Error("Unable to store Google OAuth state.");
  }
}

export async function consumeGoogleOAuthState(state: string): Promise<string | null> {
  const value = await sendRedisCommand("GETDEL", `${googleOAuthStatePrefix}${state}`);
  return typeof value === "string" ? value : null;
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
