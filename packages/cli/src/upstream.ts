/**
 * Reading an app out of somebody else's AltStore source.
 *
 * `sync` uses this to see whether an app it mirrors has a newer version upstream. The feed is put through the
 * tolerant parser rather than read raw, so an upstream that uses the legacy shape or a variant still works.
 */
import { parseFeed } from '@altshelf/core/parse'
import type { App } from '@altshelf/core/schema'
import { fetchBytes } from './http.ts'
import type { Io } from './io.ts'

export async function fetchUpstreamApp(io: Io, sourceUrl: string, bundleIdentifier: string): Promise<App> {
  const fetched = await fetchBytes(io, sourceUrl)
  const parsed = parseFeed(fetched.bytes, { url: sourceUrl })

  const app = parsed.apps.find((candidate) => candidate.bundleIdentifier === bundleIdentifier)
  if (app === undefined) {
    const available = parsed.apps.map((candidate) => candidate.bundleIdentifier).join(', ')
    throw new Error(
      `${bundleIdentifier} not found in ${sourceUrl} (available: ${available === '' ? 'none' : available})`
    )
  }
  return app
}
