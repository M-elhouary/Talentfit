import { app } from "./app.js";
import { getPort } from "./config/env.js";
import { closeAuthRateLimitRedisClient } from "./middleware/auth-rate-limit.js";
import { closeHealthCheckClients } from "./modules/health/health.checks.js";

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
const server = app.listen(port, "0.0.0.0", () => {
  console.info(`Backend listening on port ${port}`);
});

server.on("error", (err: Error & { code?: string }) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use.`);
  } else {
    console.error("Server error:", err);
  }

  runtimeProcess.exitCode = 1;
});
// if (server.getConnections.)


for (const signal of ["SIGINT", "SIGTERM"] as const) {
  runtimeProcess.on(signal, () => {
    server.close((error?: Error) => {
      if (error) {
        console.error("Failed to close the backend server cleanly.", error);
        runtimeProcess.exitCode = 1;
      }

      void Promise.all([closeHealthCheckClients(), closeAuthRateLimitRedisClient()]).catch((closeError: unknown) => {
        console.error("Failed to close backend clients cleanly.", closeError);
        runtimeProcess.exitCode = 1;
      });
    });
  });
}
