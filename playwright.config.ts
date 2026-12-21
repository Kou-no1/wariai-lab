import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/audit.spec.ts",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4173",
    launchOptions: { executablePath: process.env.CHROME },
  },
  projects: [
    {
      name: "phone",
      use: { viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    { name: "pc", use: { viewport: { width: 1366, height: 768 } } },
  ],
  webServer: { command: "npx vite preview --host 127.0.0.1", port: 4173 },
});
