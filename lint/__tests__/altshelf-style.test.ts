import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixtures = path.join(here, 'fixtures')
const require = createRequire(import.meta.url)
const oxlintBin = path.join(path.dirname(require.resolve('oxlint/package.json')), 'bin', 'oxlint')

function lint(file: string): string[] {
  const result = spawnSync(
    process.execPath,
    [oxlintBin, '-c', path.join(fixtures, 'oxlintrc.fixture.jsonc'), '--format', 'json', path.join(fixtures, file)],
    {
      encoding: 'utf8',
      cwd: fixtures
    }
  )
  const parsed = JSON.parse(result.stdout) as { diagnostics: { code: string }[] }
  return parsed.diagnostics.map((d) => d.code)
}

describe('altshelf-style', () => {
  it('rejects any file named index.*', () => {
    expect(lint('index.ts')).toContainEqual(expect.stringContaining('no-index-files'))
  })

  it('rejects lucide-react', () => {
    expect(lint('uses-lucide.tsx')).toContainEqual(expect.stringContaining('no-lucide'))
  })

  it('rejects @radix-ui/* and vaul', () => {
    expect(lint('uses-radix.tsx')).toContainEqual(expect.stringContaining('no-radix'))
    expect(lint('uses-vaul.tsx')).toContainEqual(expect.stringContaining('no-radix'))
  })

  it('rejects a named re-export of a banned module', () => {
    expect(lint('reexports-lucide.ts')).toContainEqual(expect.stringContaining('no-lucide'))
  })

  it('rejects a star re-export of a banned module', () => {
    expect(lint('reexports-all-radix.ts')).toContainEqual(expect.stringContaining('no-radix'))
  })

  it('rejects a dynamic import of a banned module', () => {
    expect(lint('dynamic-import-radix.ts')).toContainEqual(expect.stringContaining('no-radix'))
  })

  it('requires sizes on a filled next/image', () => {
    expect(lint('image-without-sizes.tsx')).toContainEqual(expect.stringContaining('next-image-sizes'))
    expect(lint('image-with-sizes.tsx')).not.toContainEqual(expect.stringContaining('next-image-sizes'))
  })

  it('passes a clean file', () => {
    expect(lint('clean.tsx')).toEqual([])
  })
})
