import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/audit.spec.ts",
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:4173",
    launchOptions: { executablePath: process.env.CHROME },
  },
  projects: [
    {
      name: "small",
      use: { viewport: { width: 375, height: 667 }, hasTouch: true },
    },
    { name: "laptop", use: { viewport: { width: 1280, height: 720 } } },
    {
      name: "phone",
      use: { viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    { name: "pc", use: { viewport: { width: 1366, height: 768 } } },
  ],
  webServer: { command: "npx vite preview --host 127.0.0.1", port: 4173 },
});
