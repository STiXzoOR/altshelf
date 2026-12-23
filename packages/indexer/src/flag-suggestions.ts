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

/** Fewer than this many is more likely a developer whose two stores have different names for them. */
const TWEAKED_THRESHOLD = 3

/** What a company adds to its name, which one store shows and the other leaves out. As `wordsOf` spells them. */
const COMPANY_ENDINGS = new Set(
  'ab ag as bv co company corp corporation gmbh inc incorporated kg limited llc llp ltd oy plc pty sa sarl sas sl srl ug'.split(
    ' '
  )
)

/** A name as the words two spellings of it share: no case, no punctuation, no company ending. */
function wordsOf(name: string): string[] {
  const words = name
    .toLowerCase()
    .replaceAll(/[.'’]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '')
  while (words.length > 1 && COMPANY_ENDINGS.has(words.at(-1) ?? '')) {
    words.pop()
  }
  return words
}

/** Whether one name is inside the other as whole words. A name with no words in it is inside nothing. */
function isSameDeveloper(first: string, second: string): boolean {
  const one = wordsOf(first)
  const other = wordsOf(second)
  if (one.length === 0 || other.length === 0) {
    return false
  }
  const [a, b] = [` ${one.join(' ')} `, ` ${other.join(' ')} `]
  return a.includes(b) || b.includes(a)
}

/** Whether a bundle id has the developer's name as one of its segments, as an id of their own has. */
function isUnderOwnName(bundleId: string, developer: string): boolean {
  const name = wordsOf(developer).join('')
  return name !== '' && bundleId.split('.').some((segment) => wordsOf(segment).join('') === name)
}

/**
 * The App Store apps whose feed names somebody else as the developer. A feed that names nobody claims nothing.
 *
 * A developer's two stores rarely spell the name alike: one has the company, the person or the contributors and the
 * other does not. So the names are compared loosely, and a few that still differ are left to the reviewer.
 */
function republished(source: FlagReviewSource, facts: FlagReviewInput['appStoreFacts']): FlagReviewApp[] {
  return source.apps.filter((app) => {
    const artist = facts.get(app.bundleId)?.artist
    const developer = app.developer?.trim() ?? ''
    if (artist === undefined || developer === '') {
      return false
    }
    return !isSameDeveloper(developer, artist) && !isUnderOwnName(app.bundleId, developer)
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
