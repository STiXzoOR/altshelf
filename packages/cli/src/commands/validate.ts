/**
 * `altshelf validate <url-or-file>` - parse a feed and report what a maintainer should fix.
 *
 * This is the command the registry workflow runs on a pull request, so its output shape is a contract.
 */
import { FeedError } from '@altshelf/core/feed-error'
import { parseFeed } from '@altshelf/core/parse'
import { validateSource } from '@altshelf/core/validate'
import type { Command } from '../dispatcher.ts'
import { formatDiagnostics } from '../format.ts'
import { EXIT, type Io, UsageError } from '../io.ts'

interface FeedSource {
  body: Uint8Array
  /** Where the feed was read from. Identity comes from here, never from the body. */
  url: string
}

async function readTarget(target: string, io: Io): Promise<FeedSource> {
  if (target.startsWith('https://') || target.startsWith('http://')) {
    const response = await io.fetch(target)
    if (!response.ok) {
      throw new Error(`${target} returned ${response.status}`)
    }
    return { body: new Uint8Array(await response.arrayBuffer()), url: target }
  }

  const path = target.startsWith('/') ? target : `${io.cwd}/${target}`
  // A local file still needs a URL, because source identity comes from where a feed is served, never from a path.
  return { body: await io.fs.read(path), url: `file://${path}` }
}

export const validate: Command = {
  summary: 'parse a feed and report what a maintainer should fix',

  async run(argv, io) {
    const [target, ...rest] = argv
    if (target === undefined) {
      throw new UsageError('usage: altshelf validate <url-or-file> [--quiet]')
    }

    const quiet = rest.includes('--quiet')
    const source = await readTarget(target, io)

    let parsed
    try {
      parsed = parseFeed(source.body, { url: source.url })
    } catch (error) {
      if (!(error instanceof FeedError)) {
        throw error
      }
      io.stderr(`${source.url} is not a feed: ${error.reason}\n`)
      return EXIT.failed
    }

    if (!quiet && parsed.warnings.length > 0) {
      io.stdout(`the parser repaired ${parsed.warnings.length} thing${parsed.warnings.length === 1 ? '' : 's'}:\n`)
      for (const warning of parsed.warnings) {
        const detail = warning.detail === undefined ? '' : ` ${warning.detail}`
        io.stdout(`  ${warning.code}${detail} x${warning.count}\n`)
      }
    }

    const diagnostics = validateSource(parsed.source, parsed.apps, parsed.news)
    io.stdout(formatDiagnostics(diagnostics))

    return diagnostics.some((diagnostic) => diagnostic.severity === 'error') ? EXIT.failed : EXIT.ok
  }
}
