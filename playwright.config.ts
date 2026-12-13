import { defineConfig } from "@playwright/test"
const baseURL = "http://127.0.0.1:3100"
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  projects: [
    { name: "desktop" },
    { name: "mobile", use: { viewport: { width: 360, height: 800 } } },
  ],
  webServer: [
    { command: "node e2e/database.mjs", url: "http://127.0.0.1:3102" },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3100",
      url: baseURL,
      env: { SUPABASE_SERVER_URL: "http://127.0.0.1:3102", SUPABASE_SECRET_KEY: "test-only" },
    },
  ],
})
