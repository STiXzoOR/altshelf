import type { ViteUserConfig } from 'vitest/config'

type TestConfig = NonNullable<ViteUserConfig['test']>

export function jsdomProject(overrides: TestConfig = {}): TestConfig {
  return {
    environment: 'jsdom',
    globals: true,
    include: ['__tests__/**/*.test.{ts,tsx}'],
    setupFiles: ['@altshelf/vitest-config/setup-jsdom'],
    // Uncapped jsdom workers starve the editor on a laptop; three is enough for our suites.
    maxWorkers: Number(process.env.VITEST_MAX_WORKERS ?? 3),
    // A cold CI runner took eight seconds over one sidebar case against the five-second default; a slow runner is
    // not a failing component.
    testTimeout: 15_000,
    passWithNoTests: true,
    ...overrides
  }
}
