import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de ponta a ponta. Rodam no servidor do Vite (npm run dev) porque o
 * robô falso (e2e/robo-falso.ts) importa o simulador direto de /src.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:5174/",
    trace: "off",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "npx vite --port 5174 --strictPort",
    url: "http://localhost:5174/",
    reuseExistingServer: !process.env.CI,
  },
});
