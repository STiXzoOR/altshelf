import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Each case runs the real linter over a fixture, and a cold CI runner took five and a half seconds on one of
  // them against a five-second default; a slow runner is not a failing rule.
  test: { include: ['__tests__/**/*.test.ts'], environment: 'node', testTimeout: 30_000 }
})
