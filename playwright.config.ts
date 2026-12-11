import { defineConfig, devices } from "@playwright/test";
import { PORT } from "./tests/tenants";

/**
 * Tests visuels et d'accessibilité, par organisation.
 * Chaque organisation est jointe par son vrai nom de domaine : Chromium résout *.example vers 127.0.0.1,
 * ce qui teste aussi la résolution de l'organisation par le middleware.
 */
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  // Les références ne sont jamais créées en CI : une capture absente est une erreur.
  updateSnapshots: process.env.CI ? "none" : "missing",
  snapshotPathTemplate: "tests/visual/__screenshots__/{arg}-{platform}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixels: 0, animations: "disabled", caret: "hide", scale: "css" },
  },
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 800 },
    locale: "fr-CA",
    timezoneId: "America/Toronto",
    launchOptions: { args: ["--host-resolver-rules=MAP *.example 127.0.0.1"] },
  },
  projects: [
    { name: "visual", testDir: "tests/visual" },
    { name: "a11y", testDir: "tests/a11y" },
  ],
  webServer: {
    // Toujours la version construite à partir du code courant (Turborepo met le build en cache).
    command: `pnpm build && pnpm --filter @careers/career-site exec next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 600_000,
    stdout: "ignore",
  },
});
