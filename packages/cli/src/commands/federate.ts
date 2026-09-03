/**
 * `altshelf federate` - list a PAL source on explore.alt.store.
 *
 * The URL is taken from the content tree's `baseURL` unless one is given, so the common case is a bare command.
 */
import { federateSource } from '../altstore-api.ts'
import { ContentError, loadTree } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { EXIT, type Io, UsageError } from '../io.ts'

export const federate: Command = {
  summary: 'list the PAL source on explore.alt.store',

  async run(argv, io: Io) {
    let source = argv.find((argument) => argument.startsWith('https://'))

    if (source === undefined) {
      let tree
      try {
        tree = await loadTree(io)
      } catch (error) {
        if (!(error instanceof ContentError)) {
          throw error
        }
        throw new UsageError('usage: altshelf federate <source url> (or run it in a source with a baseURL)')
      }

      const baseURL = tree.meta['baseURL']
      if (typeof baseURL !== 'string') {
        throw new UsageError('no baseURL in source.meta.json; pass the source URL instead')
      }
      source = `${baseURL.replace(/\/+$/, '')}/source.pal.json`
    }

    await federateSource(io, source)
    io.stdout(`listed ${source}\n`)
    return EXIT.ok
  }
}
