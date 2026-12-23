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

  it('rejects @base-ui/react, imported, re-exported and imported dynamically', () => {
    expect(lint('uses-base-ui.tsx')).toContainEqual(expect.stringContaining('no-radix'))
    expect(lint('reexports-all-base-ui.ts')).toContainEqual(expect.stringContaining('no-radix'))
    expect(lint('dynamic-import-base-ui.ts')).toContainEqual(expect.stringContaining('no-radix'))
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

describe('no-object-destructuring', () => {
  // Ported from the maintainer's next-apps house plugin. `manifest.variants` says where the value came from;
  // `const { variants }` does not. The convention predates the rule and kept losing to habit, because
  // destructuring is the overwhelming default in public React and TypeScript. A lint error does not lose.
  it('rejects a destructuring declaration with no default and no rest', () => {
    expect(lint('destructures-plainly.ts')).toContainEqual(expect.stringContaining('no-object-destructuring'))
  })

  // The two reasons that exist: a default has to be written somewhere, and a rest filter cannot be expressed
  // any other way.
  it('allows a real default and a rest filter, which cannot be written otherwise', () => {
    expect(lint('destructures-with-trigger.ts')).not.toContainEqual(expect.stringContaining('no-object-destructuring'))
  })

  it('leaves array destructuring alone, which has no member-path alternative', () => {
    expect(lint('destructures-an-array.ts')).not.toContainEqual(expect.stringContaining('no-object-destructuring'))
  })

  it('rejects a component parameter destructured without a trigger', () => {
    expect(lint('component-destructures-props.tsx')).toContainEqual(expect.stringContaining('no-object-destructuring'))
  })

  // Only PascalCase names are treated as components, so a framework-shaped callback bag is untouched.
  it('leaves a lowercase function parameter alone', () => {
    expect(lint('callback-destructures-bag.ts')).not.toContainEqual(expect.stringContaining('no-object-destructuring'))
  })
})

describe('no-inline-object-type', () => {
  it('rejects an anonymous parameter type', () => {
    expect(lint('inline-parameter-type.ts')).toContainEqual(expect.stringContaining('no-inline-object-type'))
  })

  it('rejects an anonymous return type', () => {
    expect(lint('inline-return-type.ts')).toContainEqual(expect.stringContaining('no-inline-object-type'))
  })

  it('accepts named types in both positions', () => {
    expect(lint('named-signature-types.ts')).not.toContainEqual(expect.stringContaining('no-inline-object-type'))
  })

  // The exception the rule encodes: a signature nested inside an already-named type keeps its inline members,
  // because the surrounding type is the name.
  it('allows an inline shape inside a named type', () => {
    expect(lint('inline-inside-named-type.ts')).not.toContainEqual(expect.stringContaining('no-inline-object-type'))
  })
})
