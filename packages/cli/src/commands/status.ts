/**
 * `altshelf status` - what this source ships against what its upstreams have.
 *
 * An app declares where it came from in its `upstream` block; this asks each one and prints the difference, so a
 * maintainer sees at a glance which apps are behind.
 */
import { ContentError, loadTree } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { formatTable } from '../format.ts'
import { fetchLatestRelease } from '../github.ts'
import { EXIT, type Io } from '../io.ts'
import { writeState } from '../state.ts'
import { fetchUpstreamApp } from '../upstream.ts'

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

interface Row {
  id: string
  local: string
  upstream: string
  state: 'behind' | 'current' | 'ahead' | 'unknown' | 'error'
}

async function upstreamVersion(io: Io, upstream: Record<string, unknown>, id: string): Promise<string> {
  const github = upstream['github']
  if (typeof github === 'string') {
    const release = await fetchLatestRelease(io, github, { prerelease: upstream['prerelease'] === true })
    // Tags are commonly v1.2.3; the version inside a feed is not.
    return release.tag.replace(/^v/, '')
  }

  const source = upstream['source']
  if (typeof source === 'string') {
    const app = await fetchUpstreamApp(io, source, id)
    return app.versions[0]?.version ?? '-'
  }

  return '-'
}

export const status: Command = {
  summary: 'compare each app against the upstream it came from',

  async run(argv, io: Io) {
    const write = argv.includes('--write')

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

    const rows: Row[] = []

    for (const entry of tree.apps) {
      const id = String(entry.data['bundleIdentifier'] ?? entry.name)
      const versions = Array.isArray(entry.data['versions']) ? entry.data['versions'] : []
      const local = isObject(versions[0]) ? String(versions[0]['version']) : '-'
      const upstream = entry.data['upstream']

      if (!isObject(upstream)) {
        rows.push({ id, local, upstream: '-', state: 'unknown' })
        continue
      }

      try {
        const latest = await upstreamVersion(io, upstream, id)
        const state = latest === '-' ? 'unknown' : latest === local ? 'current' : 'behind'
        rows.push({ id, local, upstream: latest, state })
      } catch (error) {
        // One unreachable upstream must not hide the state of every other app.
        rows.push({ id, local, upstream: error instanceof Error ? error.message : 'failed', state: 'error' })
      }
    }

    io.stdout(
      formatTable([
        ['app', 'local', 'upstream', ''],
        ...rows.map((row) => [row.id, row.local, row.upstream, row.state])
      ])
    )

    if (write) {
      io.stdout(`wrote ${await writeState(io, 'status', { checkedAt: io.now().toISOString(), rows })}\n`)
    }

    return rows.some((row) => row.state === 'error') ? EXIT.failed : EXIT.ok
  }
}
