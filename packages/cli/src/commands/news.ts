/**
 * `altshelf news add|list` - the news items a source publishes.
 */
import { slugify } from '@altshelf/core/source-id'
import { ContentError, loadTree, writeNews } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { formatTable } from '../format.ts'
import { EXIT, type Io, UsageError } from '../io.ts'

const USAGE =
  'usage: altshelf news list | add --title <title> [--caption <text>] [--app <bundleIdentifier>] [--url <url>]'

function flag(argv: readonly string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

export const news: Command = {
  summary: 'list or add a news item',

  async run(argv, io: Io) {
    const [subcommand] = argv
    if (subcommand === undefined) {
      throw new UsageError(USAGE)
    }

    let tree
    try {
      tree = await loadTree(io)
    } catch (error) {
      if (!(error instanceof ContentError)) {
        throw error
      }
      io.stderr(`${error.message}\n`)
      return EXIT.failed
    }

    if (subcommand === 'list') {
      io.stdout(
        formatTable([
          ['identifier', 'date', 'title'],
          ...tree.news.map((entry) => [entry.name, String(entry.data['date'] ?? ''), String(entry.data['title'] ?? '')])
        ])
      )
      return EXIT.ok
    }

    if (subcommand !== 'add') {
      throw new UsageError(USAGE)
    }

    const title = flag(argv, 'title')
    if (title === undefined) {
      throw new UsageError(USAGE)
    }

    const date = io
      .now()
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z')
    // The identifier is a URL segment and permanent, so it is derived from the title and dated to stay unique.
    const identifier = `${date.slice(0, 10)}-${slugify(title) || 'item'}`

    if (tree.news.some((entry) => entry.name === identifier)) {
      io.stderr(`news item ${identifier} already exists\n`)
      return EXIT.failed
    }

    const appID = flag(argv, 'app')
    if (appID !== undefined && !tree.apps.some((entry) => entry.name === appID)) {
      io.stderr(`no app ${appID} in apps/\n`)
      return EXIT.failed
    }

    const item: Record<string, unknown> = { identifier, title, date }
    const caption = flag(argv, 'caption')
    if (caption !== undefined) {
      item['caption'] = caption
    }
    const url = flag(argv, 'url')
    if (url !== undefined) {
      item['url'] = url
    }
    if (appID !== undefined) {
      item['appID'] = appID
    }

    io.stdout(`wrote ${await writeNews(io, item)}\n`)
    return EXIT.ok
  }
}
