import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * What no reader should download. `pnpm size:copies` says that the JavaScript has grown and not why, and it needs a
 * build. This follows the imports from every client module and names the file that brought a library in.
 *
 * - zod: the server parses every submission; the form's few rules are written out in `modules/submit/check.ts`.
 * - `cn/config`: the compiler of `cn`'s tables, which `packages/ui/scripts/cn-tables.ts` runs ahead of time.
 * - `@ui-sdk/react/drawer`: a second engine for the sheets that UI SDK's dialog already presents. Its parts are made as
 *   the module loads, so importing anything at all from `components/drawer` brings it whole.
 */
const UNWANTED = /^(zod(\/.*)?|@hookform\/resolvers(\/.*)?|cn\/(config|compiler|build)|@ui-sdk\/react\/drawer)$/

const root = join(import.meta.dirname, '../../../..')
const web = join(root, 'apps/web')

const FOLDERS = ['app', 'components', 'hooks', 'modules']

const sources = FOLDERS.flatMap((folder) =>
  readdirSync(join(web, folder), { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => join(web, folder, name))
)

/** Every module a file asks for when it runs. A type leaves nothing behind. */
function importsOf(code: string): string[] {
  const statements = code.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?'([^']+)'/gm)
  const calls = code.matchAll(/\bimport\('([^']+)'\)/g)
  return [...statements, ...calls].map((match) => match[1] ?? '')
}

/** Where one of our own modules is, or null for a package's. */
function fileOf(specifier: string, from: string): string | null {
  const workspace = /^@altshelf\/([^/]+)\/(.+)$/.exec(specifier)
  const base = specifier.startsWith('.')
    ? join(dirname(from), specifier)
    : specifier.startsWith('@/')
      ? join(web, specifier.slice(2))
      : workspace === null
        ? null
        : join(root, 'packages', workspace[1] ?? '', 'src', workspace[2] ?? '')
  return base === null ? null : (['', '.ts', '.tsx'].map((end) => base + end).find((path) => existsSync(path)) ?? null)
}

const isClient = (file: string): boolean => /^'use client'/m.test(readFileSync(file, 'utf8'))

/** Where the browser's half begins: our client modules, and the package's that a server component renders. */
const boundaries = sources.flatMap((file) =>
  isClient(file)
    ? [file]
    : importsOf(readFileSync(file, 'utf8'))
        .map((specifier) => fileOf(specifier, file))
        .filter((found) => found !== null && /\.tsx?$/.test(found) && isClient(found))
        .filter((found) => found !== null)
)

/** The path of imports from a client module to each library it must not have. */
function trespassers(): string[] {
  const found: string[] = []
  const seen = new Set<string>()
  const walk = (file: string, trail: readonly string[]): void => {
    if (seen.has(file) || !/\.tsx?$/.test(file)) {
      return
    }
    seen.add(file)
    const here = [...trail, relative(root, file)]
    const code = readFileSync(file, 'utf8')
    // A server action is a reference in the browser, and what it imports stays on the server.
    if (/^'use server'/m.test(code)) {
      return
    }
    for (const specifier of importsOf(code)) {
      if (UNWANTED.test(specifier)) {
        found.push([...here, specifier].join(' > '))
      }
      const next = fileOf(specifier, file)
      if (next !== null) {
        walk(next, here)
      }
    }
  }
  for (const file of boundaries) {
    walk(file, [])
  }
  return found
}

/** The autocomplete is the heaviest part this site has, and most readers never search. */
const ON_USE = ['@altshelf/ui/components/autocomplete', '@/components/storefront/search-suggestions']

/** A statement brings a module with the page. A call brings it when it runs. */
const statementsOf = (code: string): string[] => {
  const calls = new Set([...code.matchAll(/\bimport\('([^']+)'\)/g)].map((match) => match[1]))
  return importsOf(code).filter((specifier) => !calls.has(specifier))
}

describe('the JavaScript a reader downloads', () => {
  it('has the suggestions only once a field is used', () => {
    const withThePage = sources
      .filter((file) => statementsOf(readFileSync(file, 'utf8')).some((specifier) => ON_USE.includes(specifier)))
      .map((file) => relative(web, file))

    // The one that is itself loaded on use.
    expect(withThePage).toEqual(['components/storefront/search-suggestions.tsx'])
    expect(importsOf(readFileSync(join(web, 'components/storefront/search-field.tsx'), 'utf8'))).toContain(ON_USE[1])
  })

  it('has no library in it that no page needs there', () => {
    expect(trespassers()).toEqual([])
  })

  it('is followed through values, side effects and calls, and not through types', () => {
    const code = [
      "import type { A } from 'a'",
      "import { b } from 'b'",
      "import * as c from 'c'",
      "import {\n  d\n} from 'd'",
      "import 'e'",
      "export { f } from 'f'",
      "const g = await import('g')"
    ].join('\n')

    expect(importsOf(code)).toEqual(['b', 'c', 'd', 'e', 'f', 'g'])
  })
})
