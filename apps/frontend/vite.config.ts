
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  const webhookUrl = env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    throw new Error("DISCORD_WEBHOOK_URL is missing");
  }

  const discord = new URL(webhookUrl);

  discord.searchParams.set("wait", "true");

  return {
    plugins: [react(), tailwindcss()],

    server: {
      proxy: {
        "^/discord-webhook$": {
          target: discord.origin,
          changeOrigin: true,
          rewrite: () => discord.pathname + discord.search,
        },
      },
    },
  };
});
