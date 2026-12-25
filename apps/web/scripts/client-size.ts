/**
 * What the site's client JavaScript is made of: the modules that stand in more than one chunk, and what each route's
 * first load weighs.
 *
 * The bundler copies a small module into each chunk that wants it, and a reader who goes from one kind of page to the
 * next downloads it again. `pnpm size-limit` sees the sum and not the reason. This names the modules, from Next's own
 * analysis of the build, and fails when one of ours is copied too often (`tooManyCopies`).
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
import { readFileSync } from 'node:fs'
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

const nameOf = (path: string): string => path.replace(/^\[project\]\//, '').replace(/^node_modules\/\.pnpm\//, '')

/** The modules in more than one client chunk, the one with the most to save first. */
export function copiesOf(lines: Iterable<string>): ModuleCopies[] {
  const modules = readParts(lines)
  if (modules.size === 0) {
    throw new Error('The analysis has no client chunk in it. Run `next analyze --output` first.')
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

  console.info('First load, KB of gzip, and requests:')
  for (const load of firstLoadsOf(stats, (path) => gzipSync(readFileSync(join(root, path))).length)) {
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
  if (offenders.length > 0) {
    process.exitCode = 1
  }
}

if (process.argv[1] === import.meta.filename) {
  main()
}
