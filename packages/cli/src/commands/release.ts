/**
 * `altshelf release` - publish an ADP to a GitHub release and add the version to the app.
 *
 * The upload goes through the `gh` CLI rather than a reimplementation of GitHub's asset endpoint: a maintainer
 * publishing releases already has `gh` authenticated, and rebuilding its auth and multipart upload to avoid the
 * dependency would be more code and more ways to be wrong.
 */
import { fetchManifest, versionFromManifest } from '../adp.ts'
import { appsOf, ContentError, loadTree, prependVersion, writeApp } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { EXIT, type Io, UsageError } from '../io.ts'

const USAGE =
  'usage: altshelf release --app <bundleIdentifier> --repo <owner/name> --tag <tag> --manifest <url> [--notes <text>] [--force]'

function flag(argv: readonly string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

export const releaseBase = (repo: string, tag: string): string =>
  `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}`

export const release: Command = {
  summary: 'publish an ADP to a GitHub release and add the version',

  async run(argv, io: Io) {
    const bundleIdentifier = flag(argv, 'app')
    const repo = flag(argv, 'repo')
    const tag = flag(argv, 'tag')
    const manifestUrl = flag(argv, 'manifest')

    if (bundleIdentifier === undefined || repo === undefined || tag === undefined || manifestUrl === undefined) {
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

    const fetched = await fetchManifest(io, manifestUrl)

    // The release must exist before anything is uploaded into it.
    try {
      await io.exec('gh', ['release', 'view', tag, '--repo', repo])
    } catch {
      await io.exec('gh', [
        'release',
        'create',
        tag,
        '--repo',
        repo,
        '--title',
        tag,
        '--notes',
        flag(argv, 'notes') ?? ''
      ])
      io.stdout(`created release ${tag}\n`)
    }

    const date = fetched.lastModified === null ? io.now().toISOString() : new Date(fetched.lastModified).toISOString()

    const version = versionFromManifest(fetched.manifest, {
      manifestURL: fetched.manifestURL,
      date: date.replace(/\.\d{3}Z$/, 'Z'),
      notes: flag(argv, 'notes'),
      releaseBase: releaseBase(repo, tag)
    })

    try {
      const options = { force: argv.includes('--force'), source: appsOf(tree) }
      await writeApp(io, prependVersion(entry.data, version, options))
    } catch (error) {
      if (!(error instanceof ContentError)) {
        throw error
      }
      io.stderr(`${error.message}\n`)
      return EXIT.failed
    }

    io.stdout(`added ${fetched.manifest.version} to ${bundleIdentifier}\n`)
    return EXIT.ok
  }
}
