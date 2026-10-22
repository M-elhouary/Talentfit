import { app } from "./app.js";
import { getPort } from "./config/env.js";

let port: number;
try {
  port = getPort();
}
catch (error) {
  console.error("Failed to get the port", error);
  process.exit(0);
}
const server = app.listen(port, "0.0.0.0", () => {
  console.info(`Backend listening on port ${port}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use.`);
  } else {
    console.error("Server error:", err);
  }

  process.exitCode = 1;
});
// if (server.getConnections.)


for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close((error) => {
      if (error) {
        console.error("Failed to close the backend server cleanly.", error);
        process.exitCode = 1;
      }
    });
  });
}

