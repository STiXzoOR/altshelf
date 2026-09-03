/**
 * `altshelf sync` - pull each app's newest upstream version into the content tree.
 *
 * Nothing is written unless a version is genuinely new, and `--dry-run` writes nothing at all. A sync that rewrote
 * files on every run would make the git history useless for seeing when an app actually changed.
 */
import { ContentError, loadTree, prependVersion, writeApp } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { fetchLatestRelease, matchAsset } from '../github.ts'
import { EXIT, type Io } from '../io.ts'
import { appendLog } from '../state.ts'
import { fetchUpstreamApp } from '../upstream.ts'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

interface Found {
  version: Record<string, unknown>
  from: string
}

async function newestUpstream(io: Io, upstream: Record<string, unknown>, id: string): Promise<Found | null> {
  const github = upstream['github']
  if (typeof github === 'string') {
    const release = await fetchLatestRelease(io, github, { prerelease: upstream['prerelease'] === true })
    const asset = matchAsset(release.assets, typeof upstream['asset'] === 'string' ? upstream['asset'] : '*.ipa')
    return {
      from: `${github} ${release.tag}`,
      version: {
        version: release.tag.replace(/^v/, ''),
        date: release.publishedAt,
        localizedDescription: release.body === '' ? undefined : release.body,
        downloadURL: asset.url,
        size: asset.size
      }
    }
  }

  const source = upstream['source']
  if (typeof source === 'string') {
    const app = await fetchUpstreamApp(io, source, id)
    const latest = app.versions[0]
    return latest === undefined ? null : { from: source, version: { ...latest } }
  }

  return null
}

export const sync: Command = {
  summary: 'pull each app newest upstream version into the content tree',

  async run(argv, io: Io) {
    const dryRun = argv.includes('--dry-run')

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

    const added: { id: string; version: string; from: string }[] = []
    let failed = 0

    for (const entry of tree.apps) {
      const id = String(entry.data['bundleIdentifier'] ?? entry.name)
      const upstream = entry.data['upstream']
      if (!isObject(upstream)) {
        continue
      }

      let found: Found | null
      try {
        found = await newestUpstream(io, upstream, id)
      } catch (error) {
        // One failing upstream must not stop the others; a GitHub rate limit would otherwise abort the whole run.
        io.stderr(`${id}: ${error instanceof Error ? error.message : String(error)}\n`)
        failed += 1
        continue
      }

      if (found === null) {
        continue
      }

      const versions = (Array.isArray(entry.data['versions']) ? entry.data['versions'] : []).filter(isObject)
      const already = versions.some((existing) => existing['version'] === found.version['version'])
      if (already) {
        continue
      }

      io.stdout(`${id}: ${String(found.version['version'])} from ${found.from}\n`)
      added.push({ id, version: String(found.version['version']), from: found.from })

      if (!dryRun) {
        const cleaned = Object.fromEntries(Object.entries(found.version).filter(([, value]) => value !== undefined))
        await writeApp(io, prependVersion(entry.data, cleaned))
      }
    }

    if (added.length === 0) {
      io.stdout('everything is up to date\n')
    }
    if (!dryRun && added.length > 0) {
      await appendLog(io, 'sync', [{ at: io.now().toISOString(), added }])
    }
    if (dryRun && added.length > 0) {
      io.stdout('(dry run: nothing was written)\n')
    }

    return failed > 0 ? EXIT.failed : EXIT.ok
  }
}
