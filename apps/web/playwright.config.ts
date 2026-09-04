import { defineConfig, devices } from '@playwright/test'

const port = 3100

// workers is added via spread, not `?? undefined`, because exactOptionalPropertyTypes
// rejects an explicit undefined against Playwright's `workers?: number | string`.
export default defineConfig({
  testDir: './__e2e-tests__',
  snapshotDir: './__e2e-tests-snapshots__',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { outputFolder: '../../test-artifacts/web', open: 'never' }]],
  outputDir: '../../test-results/web',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  // The suite renders real storefronts, so the server it starts needs a database. `e2e.yml` provides one in a
  // container and seeds it; locally, point `DATABASE_URL` at any Postgres and run `pnpm --filter @altshelf/web
  // e2e:seed` first. The driver is named rather than guessed — Neon's drivers cannot speak the wire protocol.
  webServer: {
    command: `pnpm exec next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    // The build validates secrets a deployment has; CI has none of the GitHub App's and must not carry a dummy
    // private key.
    env: { ALTSHELF_DB_DRIVER: 'local', DATABASE_URL: process.env.DATABASE_URL ?? '', SKIP_ENV_VALIDATION: '1' }
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ],
  ...(process.env.CI ? { workers: 2 } : {})
})
