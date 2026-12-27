/**
 * What the site's client JavaScript is made of: the modules that stand in more than one chunk, and what each route's
 * first load weighs.
 *
 * The bundler copies a small module into each chunk that wants it, and a reader who goes from one kind of page to the
 * next downloads it again. This names the modules, from Next's own analysis of the build, and fails when one of ours is
 * copied too often (`tooManyCopies`), or when all of it together has grown past `MOST_ALTOGETHER`.
 *
 * Needs a build of the same code. The command makes the analysis beside it:
 *
 *     pnpm build
 *     pnpm size:copies
 *
 * All weights are gzip. A module's own is what the analysis gives it, which is a little more than it adds to a chunk that
 * is compressed as one; a first load is the chunks themselves.
 */
import { execFileSync } from 'node:child_process'
import { globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = join(import.meta.dirname, '..')
const statsPath = join(root, '.next/diagnostics/route-bundle-stats.json')

/**
 * A module of ours in more chunks than this, whose copies weigh more than this together, belongs to a layout or, where
 * every page draws it, to `modules/shell/on-every-page.ts`. Below `minChunkSize` the bundler always copies, so a small
 * module may stand in many chunks: one copy costs a reader less than a request does.
 */
const MOST_COPIES = 4
const MOST_EXTRA = 5000

/**
 * Every file of the site together, in bytes of gzip, the framework's too. It moves with a decision and a date in the
 * specification (§7.10), and was measured at 548 KB on 2026-12-27. The pieces beside a large file are not in it.
 */
const MOST_ALTOGETHER = 575_000

const CLIENT_CHUNK = /^\[client-fs\]\/_next\/static\/chunks\/(.+\.js)$/

interface AnalysisPart {
  type: 'part'
  route: string
  filename: string
  source_path: string
  compressed_size: number
}

export interface ModuleCopies {
  /** The module's path in the repository, or in its package. */
  module: string
  isOurs: boolean
  chunks: string[]
  routes: string[]
  /** Every copy together. */
  gzip: number
  /** What there would be to save with one copy left. */
  extra: number
}

export interface RouteStats {
  route: string
  firstLoadChunkPaths: string[]
}

export interface FirstLoad {
  route: string
  gzip: number
  requests: number
}

/** What Next writes for a route's client modules. A file that has pieces is a list, which begins with the file. */
export interface ClientManifest {
  clientModules: Record<string, { chunks: readonly (string | readonly unknown[])[] }>
}

interface Found {
  /** The weight in each chunk, by the chunk's name. */
  chunks: Map<string, number>
  routes: Set<string>
}

/** The analysis names each part once for every route that loads its chunk, so a chunk is counted for its first route. */
function readParts(lines: Iterable<string>): Map<string, Found> {
  const modules = new Map<string, Found>()
  const readFor = new Map<string, string>()

  for (const line of lines) {
    if (!line.startsWith('{"type":"part"')) {
      continue
    }
    const part = JSON.parse(line) as AnalysisPart
    const chunk = CLIENT_CHUNK.exec(part.filename)?.[1]
    if (chunk === undefined) {
      continue
    }
    const found = modules.get(part.source_path) ?? { chunks: new Map<string, number>(), routes: new Set<string>() }
    modules.set(part.source_path, found)
    found.routes.add(part.route)

    const firstRoute = readFor.get(chunk) ?? part.route
    readFor.set(chunk, firstRoute)
    if (firstRoute === part.route) {
      found.chunks.set(chunk, (found.chunks.get(chunk) ?? 0) + part.compressed_size)
    }
  }

  return modules
}

/**
 * The chunks that a reader can be sent beside each other. The rest are pieces: all that is in one is in a larger chunk as
 * well, and the browser fetches it only in that one's place, when it has the others already.
 */
export function wholeChunksOf(lines: Iterable<string>): string[] {
  const contents = new Map<string, Set<string>>()
  for (const [path, found] of readParts(lines)) {
    for (const chunk of found.chunks.keys()) {
      contents.set(chunk, (contents.get(chunk) ?? new Set<string>()).add(path))
    }
  }

  return [...contents.keys()].filter((chunk) => {
    const own = contents.get(chunk) ?? new Set<string>()
    return ![...contents.values()].some((other) => other.size > own.size && own.isSubsetOf(other))
  })
}

const nameOf = (path: string): string => path.replace(/^\[project\]\//, '').replace(/^node_modules\/\.pnpm\//, '')

/** The modules in more than one client chunk, the one with the most to save first. */
export function copiesOf(lines: Iterable<string>): ModuleCopies[] {
  const all = [...lines]
  const modules = readParts(all)
  if (modules.size === 0) {
    throw new Error('The analysis has no client chunk in it. Run `next analyze --output` first.')
  }
  const wholes = new Set(wholeChunksOf(all))
  for (const found of modules.values()) {
    for (const chunk of found.chunks.keys()) {
      if (!wholes.has(chunk)) {
        found.chunks.delete(chunk)
      }
    }
  }

  return [...modules]
    .filter(([, found]) => found.chunks.size > 1)
    .map(([path, found]) => {
      const weights = [...found.chunks.values()]
      const gzip = weights.reduce((sum, weight) => sum + weight, 0)

      return {
        module: nameOf(path),
        isOurs: /^\[project\]\/(?:apps|packages)\//.test(path) && !path.includes('/node_modules/'),
        chunks: [...found.chunks.keys()].toSorted(),
        routes: [...found.routes].toSorted(),
        gzip,
        extra: gzip - Math.min(...weights)
      }
    })
    .toSorted((a, b) => b.extra - a.extra || a.module.localeCompare(b.module))
}

export const tooManyCopies = (copies: readonly ModuleCopies[]): ModuleCopies[] =>
  copies.filter((copy) => copy.isOurs && copy.chunks.length > MOST_COPIES && copy.extra > MOST_EXTRA)

/** The files a route's client modules are in, as paths in the application. */
export function startsWith(manifest: ClientManifest): string[] {
  const files = Object.values(manifest.clientModules).flatMap((module) =>
    module.chunks.map((chunk) => String(typeof chunk === 'string' ? chunk : chunk[0]))
  )

  return [...new Set(files)].map((file) => file.replace(/^\/_next\//, '.next/'))
}

/** Each route's manifest, by the route as the build's own report names it: without the groups in parentheses. */
function readManifests(): Map<string, ClientManifest> {
  const written = globalThis as { __RSC_MANIFEST?: Record<string, ClientManifest> }
  const require = createRequire(import.meta.url)
  for (const file of globSync('.next/server/app/**/page_client-reference-manifest.js', { cwd: root })) {
    require(join(root, file))
  }

  return new Map(
    Object.entries(written.__RSC_MANIFEST ?? {}).map(([page, manifest]) => [
      page.replace(/\/page$/, '').replaceAll(/\/\([^)]*\)/g, ''),
      manifest
    ])
  )
}

/** What a reader's first page of each route costs in JavaScript, the styles left out. */
export function firstLoadsOf(stats: readonly RouteStats[], gzipOf: (path: string) => number): FirstLoad[] {
  return stats
    .map((entry) => {
      const paths = [...new Set(entry.firstLoadChunkPaths)].filter((path) => path.endsWith('.js'))
      return {
        route: entry.route,
        gzip: paths.reduce((sum, path) => sum + gzipOf(path), 0),
        requests: paths.length
      }
    })
    .toSorted((a, b) => a.route.localeCompare(b.route))
}

const kilobytes = (bytes: number): string => (bytes / 1000).toFixed(1).padStart(7)

function main(): void {
  const stats = JSON.parse(readFileSync(statsPath, 'utf8')) as RouteStats[]
  const lines = execFileSync(process.execPath, ['node_modules/next/dist/bin/next', 'analyze', 'export'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024
  }).split('\n')
  const copies = copiesOf(lines)
  const manifests = readManifests()
  const gzipOf = (path: string): number => gzipSync(readFileSync(join(root, path))).length
  const starts = stats.map((entry) => {
    const manifest = manifests.get(entry.route)
    return { ...entry, firstLoadChunkPaths: [...entry.firstLoadChunkPaths, ...(manifest ? startsWith(manifest) : [])] }
  })

  console.info('First load, KB of gzip, and requests:')
  for (const load of firstLoadsOf(starts, gzipOf)) {
    console.info(`${kilobytes(load.gzip)} ${String(load.requests).padStart(3)}  ${load.route}`)
  }

  console.info('\nIn more than one chunk: KB to save, chunks, routes, module')
  for (const copy of copies.filter((each) => each.extra >= 500)) {
    const counts = `${String(copy.chunks.length).padStart(3)} ${String(copy.routes.length).padStart(3)}`
    console.info(`${kilobytes(copy.extra)} ${counts}  ${copy.isOurs ? '' : '(library) '}${copy.module}`)
  }

  const offenders = tooManyCopies(copies)
  for (const copy of offenders) {
    console.error(`\n${copy.module} is in ${copy.chunks.length} chunks, ${kilobytes(copy.extra).trim()} KB of copies.`)
    console.error(`  ${copy.routes.join('\n  ')}`)
  }

  const altogether = wholeChunksOf(lines).reduce((sum, chunk) => sum + gzipOf(`.next/static/chunks/${chunk}`), 0)
  console.info(`\nAltogether ${kilobytes(altogether).trim()} KB, of ${kilobytes(MOST_ALTOGETHER).trim()} at most.`)
  if (offenders.length > 0 || altogether > MOST_ALTOGETHER) {
    process.exitCode = 1
  }
}

if (process.argv[1] === import.meta.filename) {
  main()
}
