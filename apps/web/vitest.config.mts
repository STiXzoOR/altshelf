import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { jsdomProject } from '@altshelf/vitest-config/jsdom'

const root = path.dirname(fileURLToPath(import.meta.url))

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
          setupFiles: ['@altshelf/vitest-config/setup-jsdom', './__tests__/setup.ts']
        }
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(root, '.storybook') })],
        test: {
          name: 'storybook',
          browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: 'chromium' }] },
          setupFiles: ['.storybook/vitest.setup.ts']
        }
      }
    ]
  }
})
