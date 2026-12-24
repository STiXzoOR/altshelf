/**
 * `altshelf version add` - add a version to an app, reading it from the artefact rather than from arguments.
 *
 * An IPA, an ADP manifest or a GitHub release all already state the version, the build, the minimum iOS and the
 * size. Asking a maintainer to retype those is how a feed ends up claiming a version it does not ship.
 */
import { fetchManifest, versionFromManifest } from '../adp.ts'
import { appsOf, ContentError, loadTree, prependVersion, writeApp } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { fetchLatestRelease, matchAsset } from '../github.ts'
import { loadBytes } from '../http.ts'
import { EXIT, type Io, UsageError } from '../io.ts'
import { inspectIpa, versionFromIpa } from '../ipa.ts'

const USAGE =
  'usage: altshelf version add --app <bundleIdentifier> (--from-ipa <path|url> --download-url <url> | --from-adp <url> | --from-github <owner/name>) [--notes <text>] [--force]'

function flag(argv: readonly string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

async function resolveVersion(argv: readonly string[], io: Io): Promise<Record<string, unknown>> {
  const notes = flag(argv, 'notes')
  const date = () =>
    io
      .now()
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z')

  const fromIpa = flag(argv, 'from-ipa')
  if (fromIpa !== undefined) {
    const loaded = await loadBytes(io, fromIpa)
    const downloadURL = flag(argv, 'download-url') ?? loaded.url
    // A local file has no URL, and AltStore needs one it can fetch.
    if (downloadURL === undefined) {
      throw new UsageError('--download-url is required when --from-ipa is a local file')
    }
    return versionFromIpa(inspectIpa(loaded.bytes), { downloadURL, date: flag(argv, 'date') ?? date(), notes })
  }

  const fromAdp = flag(argv, 'from-adp')
  if (fromAdp !== undefined) {
    const fetched = await fetchManifest(io, fromAdp)
    const when =
      fetched.lastModified === null ? date() : new Date(fetched.lastModified).toISOString().replace(/\.\d{3}Z$/, 'Z')
    return versionFromManifest(fetched.manifest, {
      manifestURL: fetched.manifestURL,
      date: flag(argv, 'date') ?? when,
      notes
    })
  }

  const fromGithub = flag(argv, 'from-github')
  if (fromGithub !== undefined) {
    const release = await fetchLatestRelease(io, fromGithub, {
      prerelease: argv.includes('--prerelease'),
      ...(flag(argv, 'tag') === undefined ? {} : { tag: flag(argv, 'tag')! })
    })
    const asset = matchAsset(release.assets, flag(argv, 'asset') ?? '*.ipa')
    const downloaded = await loadBytes(io, asset.url)
    return versionFromIpa(inspectIpa(downloaded.bytes), {
      downloadURL: asset.url,
      size: asset.size,
      date: flag(argv, 'date') ?? release.publishedAt,
      notes: notes ?? (release.body === '' ? undefined : release.body)
    })
  }

  throw new UsageError(USAGE)
}

export const version: Command = {
  summary: 'add a version to an app from an IPA, an ADP or a GitHub release',

  async run(argv, io: Io) {
    if (argv[0] !== 'add') {
      throw new UsageError(USAGE)
    }

    const bundleIdentifier = flag(argv, 'app')
    if (bundleIdentifier === undefined) {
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

    const entry = tree.apps.find((candidate) => candidate.name === bundleIdentifier)
    if (entry === undefined) {
      io.stderr(`no app ${bundleIdentifier} in apps/\n`)
      return EXIT.failed
    }

    const built = await resolveVersion(argv, io)

    try {
      const options = { force: argv.includes('--force'), source: appsOf(tree) }
      await writeApp(io, prependVersion(entry.data, built, options))
    } catch (error) {
      if (!(error instanceof ContentError)) {
        throw error
      }
      io.stderr(`${error.message}\n`)
      return EXIT.failed
    }

    io.stdout(`added ${String(built['version'])} to ${bundleIdentifier}\n`)
    return EXIT.ok
  }
}
