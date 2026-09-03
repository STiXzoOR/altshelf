import type { ViteUserConfig } from 'vitest/config'

type TestConfig = NonNullable<ViteUserConfig['test']>

export function nodeProject(overrides: TestConfig = {}): TestConfig {
  return {
    environment: 'node',
    include: ['__tests__/**/*.test.ts'],
    passWithNoTests: true,
    ...overrides
  }
}

/**
 * For a workspace whose tests touch `withTestDb`.
 *
 * PGlite is a whole Postgres compiled to WebAssembly and costs about six seconds to boot and migrate. Vitest
 * isolates modules per file by default, so each test file would start its own and they would time each other out —
 * which is exactly how `@altshelf/indexer` failed on CI while passing locally, at 16.5 seconds for one test against
 * a five-second default.
 *
 * One fork with shared modules means one database for the whole suite; `withTestDb` still isolates each test with a
 * transaction it rolls back. Any workspace that imports `@altshelf/db/test` wants this.
 */
export function databaseProject(overrides: TestConfig = {}): TestConfig {
  return nodeProject({
    pool: 'forks',
    maxWorkers: 1,
    isolate: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
    ...overrides
  })
}
