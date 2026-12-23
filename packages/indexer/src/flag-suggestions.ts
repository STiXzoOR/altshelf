/**
 * Which flags a source looks to be missing, and the evidence for each (redesign spec §7.8).
 *
 * A suggestion is never applied here. Flags are a reviewer's, so these go into an issue a reviewer reads, and the
 * registry changes by pull request alone (ADR 0001).
 */
import type { FlagReviewApp, FlagReviewSource } from '@altshelf/db/repository/sources'
import type { Flag } from '@altshelf/db/schema/enums'
import type { AppStoreFacts } from '@altshelf/db/write/app-store-facts'

export interface FlagReviewInput {
  sources: readonly FlagReviewSource[]
  /** What the App Store says about each app it has, by the bundle id as the feeds spell it. */
  appStoreFacts: ReadonlyMap<string, AppStoreFacts>
}

export interface FlagSuggestion {
  slug: string
  flag: Flag
  evidence: string
}

/** Fewer than this many is more likely a developer whose two stores spell a name differently. */
const TWEAKED_THRESHOLD = 3

const folded = (name: string): string => name.trim().toLowerCase()

/** The App Store apps whose feed names somebody else as the developer. A feed that names nobody claims nothing. */
function republished(source: FlagReviewSource, facts: FlagReviewInput['appStoreFacts']): FlagReviewApp[] {
  return source.apps.filter((app) => {
    const artist = facts.get(app.bundleId)?.artist
    const developer = folded(app.developer ?? '')
    return artist !== undefined && developer !== '' && developer !== folded(artist)
  })
}

function suggestFor(source: FlagReviewSource, facts: FlagReviewInput['appStoreFacts']): FlagSuggestion[] {
  const suggestions: FlagSuggestion[] = []
  if (source.feedNsfw && !source.flags.includes('nsfw')) {
    suggestions.push({ slug: source.slug, flag: 'nsfw', evidence: 'the feed declares nsfw: true' })
  }

  // A reviewer has already said that these two publish their own apps, whatever name the App Store has for them.
  const isOwnPublisher = source.trust === 'official' || source.trust === 'developer'
  if (isOwnPublisher || source.flags.includes('tweaked')) {
    return suggestions
  }

  const apps = republished(source, facts)
  const first = apps[0]
  if (first !== undefined && apps.length >= TWEAKED_THRESHOLD) {
    suggestions.push({
      slug: source.slug,
      flag: 'tweaked',
      // Trimmed, because a feed may wrap an id in spaces or a line break, and the App Store is asked without them.
      evidence: `${apps.length} App Store apps published here by someone other than their developer, such as ${first.bundleId.trim()}`
    })
  }
  return suggestions
}

export const suggestFlags = (input: FlagReviewInput): FlagSuggestion[] =>
  input.sources.flatMap((source) => suggestFor(source, input.appStoreFacts))
