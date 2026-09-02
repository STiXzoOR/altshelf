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
