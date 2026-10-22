import { Router } from "express";
import { createClient } from "redis";

const healthRouter = Router();
const redisClient = createClient({
  url: process.env.REDIS_URL,
  socket: { connectTimeout: 1000, reconnectStrategy: false },
});
let redisConnection: Promise<void> | undefined;

redisClient.on("error", (error) => {
  console.error("Redis health-check client error:", error);
});

async function checkRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    redisConnection ??= redisClient.connect()
      .then(() => undefined)
      .finally(() => {
        redisConnection = undefined;
      });
    await redisConnection;
  }

  await redisClient.ping();
}

export async function closeHealthCheckRedisClient(): Promise<void> {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
}

healthRouter.get("/", async (_req, res) => {
  try {
    await checkRedis();
    res.status(200).json({ status: "ok", service: "ok", redis: "ok" });
  }
  catch (error) {
    console.error("Backend health check failed:", error);
    res.status(503).json({ status: "error", service: "ok", redis: "error" });
  }
});

export { healthRouter };
