import { PrismaClient, type Prisma } from "@prisma/client";
import { createClient } from "redis";

const dependencyTimeoutMs = 1000;
const prisma = new PrismaClient();
const redisClient = createClient({
  url: process.env.REDIS_URL,
  socket: { connectTimeout: dependencyTimeoutMs, reconnectStrategy: false },
});

type DependencyStatus = "ok" | "error";

type ReadinessStatus = {
  status: DependencyStatus;
  service: "ok";
  postgres: DependencyStatus;
  redis: DependencyStatus;
};

let redisConnection: Promise<void> | undefined;

redisClient.on("error", (error) => {
  console.error("Redis health-check client error:", error);
});

async function checkPostgres(): Promise<void> {
  await prisma.$transaction(
    async (transaction: Prisma.TransactionClient) => {
      await transaction.$queryRaw`SELECT 1`;
    },
    { maxWait: dependencyTimeoutMs, timeout: dependencyTimeoutMs },
  );
}

async function connectRedis(): Promise<void> {
  if (redisClient.isOpen) {
    return;
  }

  redisConnection ??= redisClient.connect()
    .then(() => undefined)
    .finally(() => {
      redisConnection = undefined;
    });
  await redisConnection;
}

async function pingRedis(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      redisClient.ping(),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          const timeoutError = new Error("Redis health check timed out.");
          void redisClient.disconnect().catch((error: unknown) => {
            console.error("Failed to disconnect timed-out Redis health check.", error);
          });
          reject(timeoutError);
        }, dependencyTimeoutMs);
        timer.unref();
      }),
    ]);
  }
  finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

async function checkRedis(): Promise<void> {
  await connectRedis();
  await pingRedis();
}

function getDependencyStatus(result: PromiseSettledResult<void>, dependency: string): DependencyStatus {
  if (result.status === "fulfilled") {
    return "ok";
  }

  console.error(`${dependency} readiness check failed:`, result.reason);
  return "error";
}

export async function checkReadiness(): Promise<ReadinessStatus> {
  const [postgresResult, redisResult] = await Promise.allSettled([
    checkPostgres(),
    checkRedis(),
  ]);
  const postgres = getDependencyStatus(postgresResult, "PostgreSQL");
  const redis = getDependencyStatus(redisResult, "Redis");
  const ready = postgres === "ok" && redis === "ok";

  return {
    status: ready ? "ok" : "error",
    service: "ok",
    postgres,
    redis,
  };
}

export async function closeHealthCheckClients(): Promise<void> {
  await prisma.$disconnect();
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
}
