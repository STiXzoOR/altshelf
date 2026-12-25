import type { ViteUserConfig } from 'vitest/config'

type TestConfig = NonNullable<ViteUserConfig['test']>

/**
 * How long a `findBy*` or a `waitFor` waits, in place of Testing Library's one second.
 *
 * A page that streams its whole front takes jsdom two to three seconds to lay out, and a phone sheet's code is loaded
 * when it is first opened. Four seconds is generous for either and costs a passing test nothing, since the query
 * resolves the moment the element appears. A setup file passes it to its own workspace's `configure`.
 */
export const ASYNC_UTIL_TIMEOUT = 4000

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
