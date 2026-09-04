/**
 * What a directory told the crawler: a URL, who said so, and perhaps a name.
 *
 * A candidate is not an entry. It carries no trust and no flags — those are a reviewer's (`docs/patterns/registry.md`)
 * — only provenance, which is what an origin is (ADR 0029). Several inputs naming the same URL is one candidate with
 * several origins, so the pull request says "found in four places" rather than proposing it four times.
 */
import type { Origin } from '@altshelf/registry/schema'
import { normaliseFeedUrl } from '../feed-url.ts'

export interface Candidate {
  url: string
  /** Which inputs produced it. Several may, and the entry records all of them (ADR 0029). */
  origins: readonly Origin[]
  /** What the directory called it, when it said. Only a hint; the feed's own name wins. */
  name?: string
}

/**
 * The one input whose bare identifiers are hosts.
 *
 * AltStore PAL's trusted list keys marketplaces by the host their feed lives on and omits `sourceURL` for the ones
 * served at its root, so `https://<identifier>` is the feed (spec §11.1). Classic identifiers are reverse-DNS names
 * and mean nothing as hosts; turning one into a URL would be a dead fetch every week.
 */
const HOST_IDENTIFIERS: Origin = 'altstore-pal-trusted'

export function normaliseCandidate(raw: string, origin: Origin, name?: string): Candidate | null {
  const spelled = raw.includes('://') || origin !== HOST_IDENTIFIERS ? raw : `https://${raw}`
  const url = normaliseFeedUrl(spelled)
  if (url === null) {
    return null
  }
  return name === undefined ? { url, origins: [origin] } : { url, origins: [origin], name }
}

/** One candidate per URL, origins unioned and sorted, the first name kept, ordered by URL. */
export function mergeCandidates(candidates: readonly Candidate[]): readonly Candidate[] {
  const byUrl = new Map<string, { origins: Set<Origin>; name: string | undefined }>()
  for (const candidate of candidates) {
    const existing = byUrl.get(candidate.url)
    if (existing === undefined) {
      byUrl.set(candidate.url, { origins: new Set(candidate.origins), name: candidate.name })
      continue
    }
    for (const origin of candidate.origins) {
      existing.origins.add(origin)
    }
    existing.name ??= candidate.name
  }

  return [...byUrl]
    .toSorted((left, right) => left[0].localeCompare(right[0]))
    .map(([url, merged]) => {
      const origins = [...merged.origins].toSorted()
      return merged.name === undefined ? { url, origins } : { url, origins, name: merged.name }
    })
}
