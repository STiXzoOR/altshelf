import { databaseProject } from '@altshelf/vitest-config/node'
import { defineConfig } from 'vitest/config'

// This package's run and health tests drive a real Postgres through `@altshelf/db/test`.
export default defineConfig({ test: databaseProject() })
