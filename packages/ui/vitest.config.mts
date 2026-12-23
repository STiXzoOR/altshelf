import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { jsdomProject } from '@altshelf/vitest-config/jsdom'

export default defineConfig({
  plugins: [react()],
  test: jsdomProject({ setupFiles: ['@altshelf/vitest-config/setup-jsdom', './__tests__/setup.ts'] })
})
