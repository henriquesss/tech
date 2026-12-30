import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    // next-intl: lets Vite resolve its "next/server" imports, which Node.js can't.
    // next-themes: lets a test import it again once there is a window.
    server: { deps: { inline: ["next-intl", "next-themes"] } },
  },
});
