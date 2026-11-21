import { app } from "./app.js";
import { getPort } from "./config/env.js";
import { prisma } from "./database/client.js";
import { closeAuthRateLimitRedisClient } from "./middleware/auth-rate-limit.js";
import { closeHealthCheckClients } from "./modules/health/health.checks.js";
import { startEmailOutboxWorker } from "./modules/email/email-outbox-worker.js";

const runtimeProcess = (globalThis as unknown as {
  process: {
    exit(code?: number): never;
    exitCode?: number;
    on(signal: string, listener: () => void): void;
  };
}).process;

function getRuntimePort(): number {
  try {
    return getPort();
  }
  catch (error) {
    console.error("Failed to get the port", error);
    runtimeProcess.exitCode = 1;
    throw error;
  }
}

const port = getRuntimePort();
const stopEmailOutboxWorker = startEmailOutboxWorker();
const server = app.listen(port, "0.0.0.0", () => {
server.on("error", (err: Error & { code?: string }) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use.`);
    } else {
      console.error("Server error:", err);
    }
  
    runtimeProcess.exitCode = 1;
  });
  console.info(`Backend listening on port ${port}`);
});

// if (server.getConnections.)


let shutdownPromise: Promise<void> | undefined;

function shutdown(): Promise<void> {
  shutdownPromise ??= (async () => {
    if (server.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error?: Error) => error ? reject(error) : resolve());
      });
    }

    const workerResult = await Promise.allSettled([stopEmailOutboxWorker()]);
    for (const result of workerResult) {
      if (result.status === "rejected") {
        console.error("Failed to stop the email outbox worker cleanly.", result.reason);
        runtimeProcess.exitCode = 1;
      }
    }

    const cleanupResults = await Promise.allSettled([
      prisma.$disconnect(),
      closeHealthCheckClients(),
      closeAuthRateLimitRedisClient(),
    ]);

    for (const result of cleanupResults) {
      if (result.status === "rejected") {
        console.error("Failed to close backend clients cleanly.", result.reason);
        runtimeProcess.exitCode = 1;
      }
    }
  })();

  return shutdownPromise;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  runtimeProcess.on(signal, () => {
    void shutdown().catch((error: unknown) => {
      console.error("Failed to close the backend server cleanly.", error);
      runtimeProcess.exitCode = 1;
    });
  });
}
