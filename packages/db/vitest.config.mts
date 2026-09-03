import { databaseProject } from '@altshelf/vitest-config/node'
import { defineConfig } from 'vitest/config'

export default defineConfig({ test: databaseProject() })
