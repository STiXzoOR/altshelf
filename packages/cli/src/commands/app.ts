/**
 * `altshelf app list|show|remove` - read and prune the apps in a content tree.
 *
 * Adding an app with a version from an IPA or a GitHub release is `altshelf sync` and `altshelf release`; this
 * command is the part that needs no network.
 */
import { ContentError, loadTree, writeMeta } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { formatTable } from '../format.ts'
import { EXIT, type Io, UsageError } from '../io.ts'

const USAGE = 'usage: altshelf app list | show <bundleIdentifier> | remove <bundleIdentifier>'

export const app: Command = {
  summary: 'list, show or remove an app in the content tree',

  async run(argv, io: Io) {
    const [subcommand, identifier] = argv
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
      const rows = [
        ['bundle identifier', 'name', 'versions'],
        ...tree.apps.map((entry) => [
          String(entry.data['bundleIdentifier'] ?? entry.name),
          String(entry.data['name'] ?? ''),
          String(Array.isArray(entry.data['versions']) ? entry.data['versions'].length : 0)
        ])
      ]
      io.stdout(formatTable(rows))
      return EXIT.ok
    }

    if (identifier === undefined) {
      throw new UsageError(USAGE)
    }
    const found = tree.apps.find((entry) => entry.name === identifier)

    if (found === undefined) {
      io.stderr(`no app ${identifier} in apps/\n`)
      return EXIT.failed
    }

    if (subcommand === 'show') {
      io.stdout(`${JSON.stringify(found.data, null, 2)}\n`)
      return EXIT.ok
    }

    if (subcommand === 'remove') {
      await io.fs.remove(`${io.cwd}/${found.file}`)
      io.stdout(`removed ${found.file}\n`)

      // A removed app must not stay in featuredApps, or the client shows a dead reference.
      const featured = tree.meta['featuredApps']
      if (Array.isArray(featured) && featured.includes(identifier)) {
        await writeMeta(io, { ...tree.meta, featuredApps: featured.filter((id) => id !== identifier) })
        io.stdout(`unfeatured ${identifier}\n`)
      }

      // News is not rewritten: an item about a removed app is the maintainer's call, so it is reported, not fixed.
      const referencing = tree.news.filter((entry) => entry.data['appID'] === identifier)
      for (const entry of referencing) {
        io.stdout(`note: ${entry.file} still references ${identifier}\n`)
      }

      return EXIT.ok
    }

    throw new UsageError(USAGE)
  }
}
