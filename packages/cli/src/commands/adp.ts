/**
 * `altshelf adp` - the AltStore PAL side of publishing.
 *
 * `inspect` reads a manifest, `process` hands a notarized ADP to AltStore, `status` asks how it is getting on, and
 * `register` gets the token that goes into App Store Connect.
 */
import { fetchManifest } from '../adp.ts'
import { adpStatus, processADP, registerDeveloper } from '../altstore-api.ts'
import type { Command } from '../dispatcher.ts'
import { formatBytes, formatTable } from '../format.ts'
import { EXIT, type Io, UsageError } from '../io.ts'

const USAGE =
  'usage: altshelf adp inspect <url> | status <adpID> | process <adpID> | register --developer <id> --email <email>'

function flag(argv: readonly string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

export const adp: Command = {
  summary: 'inspect an ADP manifest, or drive the AltStore PAL API',

  async run(argv, io: Io) {
    const [subcommand, argument] = argv

    if (subcommand === 'inspect') {
      if (argument === undefined) {
        throw new UsageError(USAGE)
      }
      const fetched = await fetchManifest(io, argument)
      const manifest = fetched.manifest
      io.stdout(
        formatTable([
          ['bundle', manifest.bundleIdentifier],
          ['version', `${manifest.version}${manifest.buildVersion === undefined ? '' : ` (${manifest.buildVersion})`}`],
          ['marketplace id', manifest.marketplaceID ?? '-'],
          ['minimum iOS', manifest.minOSVersion ?? '-'],
          ['size', formatBytes(manifest.size)],
          ['variants', String(manifest.variants.length)],
          ['deltas', String(manifest.deltas.length)],
          ['manifest', fetched.manifestURL]
        ])
      )
      return EXIT.ok
    }

    if (subcommand === 'status') {
      if (argument === undefined) {
        throw new UsageError(USAGE)
      }
      const result = await adpStatus(io, argument)
      io.stdout(`${result.downloadURL ?? result.status ?? 'unknown'}\n`)
      // Not ready yet is not a failure; a workflow polls on exit 0 and stops on a real error.
      return EXIT.ok
    }

    if (subcommand === 'process') {
      if (argument === undefined) {
        throw new UsageError(USAGE)
      }
      io.stdout(`${(await processADP(io, argument)).status ?? 'submitted'}\n`)
      return EXIT.ok
    }

    if (subcommand === 'register') {
      const developer = flag(argv, 'developer')
      const email = flag(argv, 'email')
      if (developer === undefined || email === undefined) {
        throw new UsageError(USAGE)
      }

      const registration = await registerDeveloper(io, developer, email)
      io.stdout(`${registration.token}\n`)
      io.stderr(`expires ${registration.expiration}; paste it into App Store Connect, Integrations, Marketplace\n`)
      return EXIT.ok
    }

    throw new UsageError(USAGE)
  }
}
