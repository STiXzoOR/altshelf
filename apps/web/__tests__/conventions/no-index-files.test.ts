import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { glob } from 'tinyglobby'
import { expect, it } from 'vitest'

// Two levels up from apps/web is the repository root.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')

it('has no index files anywhere in the repository', async () => {
  const files = await glob('**/index.{ts,tsx,js,jsx,mjs,cjs,mts,cts}', {
    cwd: repoRoot,
    ignore: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/.turbo/**',
      'lint/__tests__/fixtures/**'
    ]
  })
  expect(files).toEqual([])
})

it('keeps the lint fixtures out of oxlint discovery', async () => {
  // A discoverable config in the fixtures would override the root one and re-enable the fixture violations.
  const configs = await glob('lint/__tests__/fixtures/**/.oxlintrc.json', { cwd: repoRoot, dot: true })
  expect(configs).toEqual([])
})
