import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const frontendDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendDirectory, "VITE_");
  const apiProxyTarget =
    env.VITE_API_PROXY_TARGET ||
    process.env.VITE_API_PROXY_TARGET ||
    "http://localhost:8081";

  return {
    envDir: frontendDirectory,
    plugins: [react(), tailwindcss()],
    server: {
      // this for local development
      // allow this domain  without redirect t
      allowedHosts: ["localhost", "talentfit.tech"],
      proxy: {
        "/api/chat/ws": { target: apiProxyTarget, ws: true },
        "/api": apiProxyTarget,
      },
    },
  };
});
