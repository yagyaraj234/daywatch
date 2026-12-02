import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3497";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  use: { baseURL },
  webServer: {
    command: "bun run build && bun run start --hostname 127.0.0.1 --port 3497",
    url: baseURL,
    timeout: 120_000,
  },
});
