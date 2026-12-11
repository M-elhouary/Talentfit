import { app } from "./app.js";
import { getPort } from "./config/env.js";
import { prisma } from "./database/client.js";
import { closeAuthRateLimitRedisClient } from "./middleware/auth-rate-limit.js";
import { closeHealthCheckClients } from "./modules/health/health.checks.js";
import { startEmailOutboxWorker } from "./modules/email/email-outbox-worker.js";
import { attachMessagesWebSocket, closeMessagesWebSocket } from "./modules/messages/messages.websocket.js";

const port = getPort();
const stopEmailOutboxWorker = startEmailOutboxWorker();
const server = app.listen(port, "0.0.0.0", () => {
  console.info(`Backend listening on port ${port}`);
});
attachMessagesWebSocket(server);

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use.`);
  } else {
    console.error("Server error:", error);
  }
  process.exitCode = 1;
});

let shutdownPromise: Promise<void> | undefined;

function shutdown(): Promise<void> {
  shutdownPromise ??= (async () => {
    try {
      await closeMessagesWebSocket();
    } catch (error) {
      console.error("Failed to close messaging WebSocket clients cleanly.", error);
      process.exitCode = 1;
    }

    if (server.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error?: Error) => error ? reject(error) : resolve());
      });
    }

    try {
      await stopEmailOutboxWorker();
    } catch (error) {
      console.error("Failed to stop the email outbox worker cleanly.", error);
      process.exitCode = 1;
    }

    const cleanupResults = await Promise.allSettled([
      prisma.$disconnect(),
      closeHealthCheckClients(),
      closeAuthRateLimitRedisClient(),
    ]);

    for (const result of cleanupResults) {
      if (result.status === "rejected") {
        console.error("Failed to close backend clients cleanly.", result.reason);
        process.exitCode = 1;
      }
    }
  })();

  return shutdownPromise;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void shutdown().catch((error: unknown) => {
      console.error("Failed to close the backend server cleanly.", error);
      process.exitCode = 1;
    });
  });
}
