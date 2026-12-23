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

/** What a feed writes beside a developer's name when the app is no longer as that developer made it. */
const CHANGED = new Set(
  'crack cracked hack hacked injected mod modded modified mods patch patched tweak tweaked tweaks unlocked'.split(' ')
)

/** A shorter name than this is in too many others to be looked for inside one. */
const SHORTEST_NAME = 3

const isShort = (words: readonly string[]): boolean => words.join('').length < SHORTEST_NAME

/**
 * Whether the feed's name and the App Store's are one developer's: the same words, or one name inside the other as whole
 * words. "Spotify, modded by somebody" has Spotify's name in it and is not Spotify, so such a name has to be the same.
 */
function isSameDeveloper(developer: string, artist: string): boolean {
  const ours = wordsOf(developer)
  const theirs = wordsOf(artist)
  if (ours.length === 0 || theirs.length === 0) {
    return false
  }
  const [a, b] = [` ${ours.join(' ')} `, ` ${theirs.join(' ')} `]
  if (isShort(ours) || isShort(theirs) || ours.some((word) => CHANGED.has(word))) {
    return a === b
  }
  return a.includes(b) || b.includes(a)
}

/**
 * Whether a bundle id has the developer's name where a vendor's stands, in the first two segments: `com.example.app` or
 * `example.app`. Further on it is the app's own name, which a feed may give for its developer.
 */
function isUnderOwnName(bundleId: string, developer: string): boolean {
  const words = wordsOf(developer)
  return (
    !isShort(words) &&
    bundleId
      .split('.')
      .slice(0, 2)
      .some((segment) => wordsOf(segment).join('') === words.join(''))
  )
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
