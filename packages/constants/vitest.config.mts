import { defineConfig } from 'vitest/config'
import { nodeProject } from '@altshelf/vitest-config/node'

export default defineConfig({ test: nodeProject() })
