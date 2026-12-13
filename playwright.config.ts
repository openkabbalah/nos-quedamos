import { defineConfig } from "@playwright/test"
const baseURL = "http://127.0.0.1:3100"
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  projects: [
    { name: "desktop" },
    { name: "mobile", use: { viewport: { width: 360, height: 800 } } },
  ],
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3100", url: baseURL },
})
