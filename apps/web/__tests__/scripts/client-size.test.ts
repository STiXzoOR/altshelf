import { describe, expect, it } from 'vitest'
import { copiesOf, firstLoadsOf, startsWith, tooManyCopies, wholeChunksOf } from '../../scripts/client-size.ts'

const CHROME = '[project]/apps/web/components/shell/hub-chrome.tsx'
const ICON = '[project]/packages/ui/src/components/icon.tsx'
const LIBRARY = '[project]/node_modules/.pnpm/clsx@2.1.1/node_modules/clsx/dist/clsx.mjs'

const chunk = (name: string) => `[client-fs]/_next/static/chunks/${name}.js`
const part = (route: string, filename: string, module: string, gzip: number) =>
  JSON.stringify({
    type: 'part',
    route,
    filename,
    source_path: module,
    size: gzip * 3,
    compressed_size: gzip
  })

describe('the copies of a module among the client chunks', () => {
  it('counts a chunk once however many routes load it, and names those routes', () => {
    const copies = copiesOf([
      part('/apps', chunk('a'), CHROME, 100),
      part('/games', chunk('a'), CHROME, 100),
      part('/games', chunk('b'), CHROME, 110),
      part('/games', chunk('b'), LIBRARY, 20),
      part('/apps', chunk('a'), ICON, 40)
    ])

    expect(copies).toEqual([
      {
        module: 'apps/web/components/shell/hub-chrome.tsx',
        isOurs: true,
        chunks: ['a.js', 'b.js'],
        routes: ['/apps', '/games'],
        gzip: 210,
        extra: 110
      }
    ])
  })

  it('adds up the parts a module has in one chunk', () => {
    const copies = copiesOf([
      part('/apps', chunk('a'), CHROME, 60),
      part('/apps', chunk('a'), CHROME, 40),
      part('/news', chunk('b'), CHROME, 100)
    ])

    expect(copies[0]).toMatchObject({ gzip: 200, extra: 100 })
  })

  it('looks at nothing but the chunks a browser loads', () => {
    const server = '[output]/apps/web/.next/server/chunks/ssr/one.js'

    expect(
      copiesOf([
        '{"type":"meta","schema_version":1}',
        '',
        part('/apps', chunk('a'), CHROME, 100),
        part('/apps', server, CHROME, 100)
      ])
    ).toEqual([])
  })

  it('puts what costs most first, and tells ours from a library’s', () => {
    const copies = copiesOf([
      part('/apps', chunk('a'), ICON, 10),
      part('/apps', chunk('b'), ICON, 10),
      part('/apps', chunk('a'), LIBRARY, 500),
      part('/apps', chunk('b'), LIBRARY, 500)
    ])

    expect(copies.map((copy) => [copy.module, copy.isOurs])).toEqual([
      ['clsx@2.1.1/node_modules/clsx/dist/clsx.mjs', false],
      ['packages/ui/src/components/icon.tsx', true]
    ])
  })

  it('refuses an analysis without a single client chunk, which would otherwise pass as one without copies', () => {
    expect(() => copiesOf(['{"type":"meta","schema_version":1}'])).toThrow(/no client chunk/)
  })
})

/**
 * The bundler sets the pieces of a large file beside it, and a browser that has some of them fetches the others in its
 * place. Nobody is sent the file and its pieces.
 */
describe('a file and the pieces it was made of', () => {
  const parts = [
    part('/apps', chunk('whole'), CHROME, 100),
    part('/apps', chunk('whole'), ICON, 40),
    part('/apps', chunk('piece'), CHROME, 100),
    part('/news', chunk('other'), ICON, 40),
    part('/news', chunk('other'), LIBRARY, 40)
  ]

  it('counts as one: what is all in a larger file is a piece of it', () => {
    expect(wholeChunksOf(parts).toSorted()).toEqual(['other.js', 'whole.js'])
  })

  it('keeps one of two files with the same modules', () => {
    const twins = [part('/apps', chunk('a'), CHROME, 100), part('/news', chunk('b'), CHROME, 100)]

    expect(wholeChunksOf(twins).toSorted()).toEqual(['a.js', 'b.js'])
  })

  it('is no copy of what is in it', () => {
    expect(copiesOf(parts).map((copy) => [copy.module, copy.chunks])).toEqual([
      ['packages/ui/src/components/icon.tsx', ['other.js', 'whole.js']]
    ])
  })
})

describe('the guard', () => {
  const inChunks = (module: string, count: number) =>
    Array.from({ length: count }, (_, index) => part('/apps', chunk(`c${index}`), module, 1500))

  it('lets a module of ours stand in four chunks and not in five', () => {
    expect(tooManyCopies(copiesOf(inChunks(CHROME, 4)))).toEqual([])
    expect(tooManyCopies(copiesOf(inChunks(CHROME, 5))).map((copy) => copy.module)).toEqual([
      'apps/web/components/shell/hub-chrome.tsx'
    ])
  })

  it('lets a small module be copied as often as the bundler likes, until its copies weigh something together', () => {
    const small = (count: number) =>
      Array.from({ length: count }, (_, index) => part('/apps', chunk(`c${index}`), ICON, 600))

    expect(tooManyCopies(copiesOf(small(9)))).toEqual([])
    expect(tooManyCopies(copiesOf(small(10)))).toHaveLength(1)
  })

  it('says nothing about a library, which is the bundler’s business', () => {
    expect(tooManyCopies(copiesOf(inChunks(LIBRARY, 9)))).toEqual([])
  })
})

describe('the first load of a route', () => {
  it('is in its manifest, where a file with pieces is a list that begins with the file', () => {
    const one = '/_next/static/chunks/one.js'
    const two = ['/_next/static/chunks/two.js', ['static/chunks/two-a.js', 'static/chunks/two-b.js'], [7, 8]]
    const manifest = { clientModules: { a: { chunks: [one, two] }, b: { chunks: [one] } } }

    expect(startsWith(manifest)).toEqual(['.next/static/chunks/one.js', '.next/static/chunks/two.js'])
  })

  it('is what its chunks weigh, each once, without the styles', () => {
    const weights: Record<string, number> = { '.next/a.js': 1000, '.next/b.js': 500 }
    const stats = [
      { route: '/', firstLoadChunkPaths: ['.next/a.js', '.next/b.js', '.next/a.js', '.next/c.css'] },
      { route: '/news', firstLoadChunkPaths: ['.next/a.js'] }
    ]

    expect(firstLoadsOf(stats, (path) => weights[path] ?? Number.NaN)).toEqual([
      { route: '/', gzip: 1500, requests: 2 },
      { route: '/news', gzip: 1000, requests: 1 }
    ])
  })
})
