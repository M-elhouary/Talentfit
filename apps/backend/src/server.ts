import { app } from "./app.js";
import { getPort } from "./config/env.js";

const port = getPort();
const server = app.listen(port, "0.0.0.0", () => {
  console.info(`Backend listening on port ${port}`);
});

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
