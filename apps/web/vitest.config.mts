import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { jsdomProject } from '@altshelf/vitest-config/jsdom'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': root } },
  test: {
    projects: [{ extends: true, test: { ...jsdomProject(), name: 'unit' } }]
  }
})
