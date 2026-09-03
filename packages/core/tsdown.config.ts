import { defineConfig } from 'tsdown'

// One entry per module, never a barrel: the exports map in package.json is the public surface, and this mirrors it.
export default defineConfig({
  entry: ['src/**/*.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  outDir: 'dist',
  treeshake: true
})
