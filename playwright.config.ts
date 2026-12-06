import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3187";

export default defineConfig({
  testMatch: ["app/**/*.test.ts", "components/**/*.test.ts"],
  use: { baseURL },
  webServer: {
    command: "pnpm exec next start --hostname 127.0.0.1 --port 3187",
    url: baseURL,
    env: {
      DATABASE_URL: "postgresql://localhost:1/catalog_test",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
