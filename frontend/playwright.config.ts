import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the real FastAPI server serving the built frontend
// (`npm run build` first). Set PYTHON to the interpreter that has the backend installed.
const PORT = 8765;
const python = process.env.PYTHON ?? "python";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "th-TH",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `${python} -m uvicorn medora.api:app --port ${PORT}`,
    cwd: "../backend",
    env: { MEDORA_USE_CLAUDE: "0" },
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
  },
});
