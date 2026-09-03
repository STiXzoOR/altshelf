import { nodeProject } from '@altshelf/vitest-config/node'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: nodeProject({
    // PGlite is a whole Postgres compiled to WebAssembly: booting one and applying the migrations costs about six
    // seconds. Vitest isolates modules per file by default, so five test files meant five of them starting at once
    // and timing each other out. One fork with shared modules means one database for the suite, and `withTestDb`
    // still isolates each test with a transaction it rolls back.
    pool: 'forks',
    maxWorkers: 1,
    isolate: false,
    testTimeout: 30_000
  })
})
