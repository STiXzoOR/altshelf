import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'
import { jsdomProject } from '@altshelf/vitest-config/jsdom'
import { nodeProject } from '@altshelf/vitest-config/node'
import { stubSecrets } from './__tests__/helpers/secrets.ts'

const root = path.dirname(fileURLToPath(import.meta.url))

/**
 * Before anything else, because the Storybook project's plugin loads `next.config.ts` while Vitest is still
 * setting the projects up — and `next.config.ts` validates the secrets. That happens in the main process, where no
 * setup file has run yet, so a suite with no `env.ts` values would fail before it collected a single test.
 */
stubSecrets()

/**
 * The data layer's tests read a real catalogue in memory and need no document, so they run in Node. They run after the
 * others and one file at a time, because one of them measures how long a search takes.
 */
const DATABASE_TESTS = '__tests__/data/db/**/*.test.ts'

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [react()],
        resolve: { alias: { '@': root } },
        test: {
          ...jsdomProject(),
          name: 'unit',
          exclude: [...configDefaults.exclude, DATABASE_TESTS],
          setupFiles: ['@altshelf/vitest-config/setup-jsdom', './__tests__/setup.ts'],
          // A page test renders the whole front through jsdom, which takes it two to three seconds; the five-second
          // default left a loaded machine no margin. `__tests__/setup.ts` raises the query window to match.
          testTimeout: 15_000,
          // `next-intl`'s server entries import `next/server`, which Node cannot resolve as an external from
          // inside another package's ESM. Vite resolves it correctly once the package is transformed rather than
          // externalised, which is also how Next itself loads it.
          server: { deps: { inline: ['next-intl'] } }
        }
      },
      {
        extends: true,
        resolve: { alias: { '@': root } },
        test: {
          ...nodeProject({ include: [DATABASE_TESTS], maxWorkers: 1, testTimeout: 60_000 }),
          name: 'data',
          setupFiles: ['./__tests__/setup-data.ts'],
          // Vitest refuses two projects with different worker counts in one group.
          sequence: { groupOrder: 1 }
        }
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(root, '.storybook') })],
        test: {
          name: 'storybook',
          browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: 'chromium' }] }
        }
      }
    ]
  }
})
