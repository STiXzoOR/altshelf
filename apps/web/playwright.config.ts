import { generateKeyPairSync } from 'node:crypto'
import { defineConfig, devices } from '@playwright/test'

const port = 3100

/**
 * A throwaway RSA key for the App client, minted per run and never written anywhere.
 *
 * The submit flow signs a JSON Web Token with the App's private key before it talks to GitHub, and
 * `support/msw-preload.ts` answers as GitHub. The key only has to be a real key; which one is irrelevant.
 */
const appKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({
  type: 'pkcs1',
  format: 'pem'
}) as string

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
    // Preloaded with the MSW server that answers as GitHub and serves one feed, so the submit flow runs end to
    // end without a socket leaving the machine.
    command: `node --import ./__e2e-tests__/support/msw-preload.ts node_modules/next/dist/bin/next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    // The server's own output, so a failing action can be read in the run rather than guessed at.
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 60_000,
    // The build validates secrets a deployment has; CI has none of the GitHub App's and must not carry a dummy
    // private key.
    env: {
      ALTSHELF_DB_DRIVER: 'local',
      DATABASE_URL: process.env.DATABASE_URL ?? '',
      SKIP_ENV_VALIDATION: '1',
      // Not Vercel: BotID's client would otherwise hold every submission for a challenge script that is a 404 here.
      // The build that produced `.next` must have run without `VERCEL` too — it is what renders the shell.
      VERCEL: '',
      CRON_SECRET: 'e2e-cron-secret-that-is-long-enough-000',
      GITHUB_APP_ID: '1',
      GITHUB_APP_INSTALLATION_ID: '1',
      GITHUB_APP_PRIVATE_KEY: appKey
    }
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ],
  ...(process.env.CI ? { workers: 2 } : {})
})
