/**
 * Which category an app belongs to, decided from everything the index run knows (redesign spec §7.8).
 *
 * Most feeds never say, and a shelf called Other holding nine apps in ten is no shelf. The order is by how much each
 * answer is worth: a reviewer, the feed that publishes the app, another feed that carries it, the App Store, and last
 * the words in its name. An app none of them can place is `other`, honestly.
 */
import { CATEGORIES, type Category } from '@altshelf/core/categories'
import type { CategorySource } from '../schema/enums.ts'

export interface CategoryInput {
  override?: Category | undefined
  /** What the canonical listing's feed says. `other` is what a feed that says nothing is read as. */
  declared: Category
  /** What every other source carrying the app says. */
  othersDeclared: readonly Category[]
  /** The App Store's own name for the genre. */
  appStoreGenre?: string | undefined
  name: string
  subtitle?: string | undefined
}

export interface CategoryDecision {
  category: Category
  from: CategorySource
}

export const GENRE_TO_CATEGORY: Readonly<Record<string, Category>> = {
  Games: 'games',
  'Photo & Video': 'photo-video',
  'Graphics & Design': 'photo-video',
  'Social Networking': 'social',
  Entertainment: 'entertainment',
  Music: 'entertainment',
  Books: 'entertainment',
  // What the lookup answers for Books.
  Book: 'entertainment',
  'Magazines & Newspapers': 'entertainment',
  News: 'entertainment',
  Sports: 'entertainment',
  'Developer Tools': 'developer',
  Utilities: 'utilities',
  Productivity: 'utilities',
  Business: 'utilities',
  Finance: 'utilities',
  Reference: 'utilities',
  Navigation: 'utilities',
  Weather: 'utilities',
  Education: 'utilities',
  Lifestyle: 'lifestyle',
  'Health & Fitness': 'lifestyle',
  'Food & Drink': 'lifestyle',
  Travel: 'lifestyle',
  Shopping: 'lifestyle',
  Medical: 'lifestyle'
}

export interface KeywordRule {
  pattern: RegExp
  category: Category
}

/** The first match wins, so a rule that names a kind of app comes before one that names a broad subject. */
export const KEYWORD_RULES: readonly KeywordRule[] = [
  {
    pattern: /emulat|\bnes\b|\bsnes\b|game ?boy|\bgba\b|\bn64\b|\bpsp\b|playstation|nintendo|retroarch/i,
    category: 'games'
  },
  { pattern: /\b(terminal|ssh|shell|jit|debugger|compiler|ide|python|git)\b/i, category: 'developer' },
  { pattern: /\b(youtube|music|video player|anime|manga|movies|podcast|radio)\b/i, category: 'entertainment' },
  { pattern: /\b(discord|twitter|reddit|telegram|whatsapp|tiktok|instagram|messenger)\b/i, category: 'social' },
  { pattern: /\b(camera|photo|wallpaper)\b/i, category: 'photo-video' },
  { pattern: /\b(vpn|file manager|keyboard|signer|sideload)\b/i, category: 'utilities' }
]

/** The category most of them name. A tie goes to the one `CATEGORIES` lists first, so a rerun answers the same. */
function mostCommon(declared: readonly Category[]): Category | undefined {
  const countOf = (category: Category): number => declared.filter((candidate) => candidate === category).length

  return CATEGORIES.filter((category) => category !== 'other' && declared.includes(category)).toSorted(
    (left, right) => countOf(right) - countOf(left)
  )[0]
}

export function decideCategory(input: CategoryInput): CategoryDecision {
  if (input.override !== undefined) {
    return { category: input.override, from: 'override' }
  }
  if (input.declared !== 'other') {
    return { category: input.declared, from: 'feed' }
  }

  const borrowed = mostCommon(input.othersDeclared)
  if (borrowed !== undefined) {
    return { category: borrowed, from: 'other-source' }
  }

  const genre = input.appStoreGenre
  const mapped = genre !== undefined && Object.hasOwn(GENRE_TO_CATEGORY, genre) ? GENRE_TO_CATEGORY[genre] : undefined
  if (mapped !== undefined) {
    return { category: mapped, from: 'app-store' }
  }

  const words = `${input.name} ${input.subtitle ?? ''}`
  const rule = KEYWORD_RULES.find((candidate) => candidate.pattern.test(words))
  return rule === undefined ? { category: 'other', from: 'none' } : { category: rule.category, from: 'keywords' }
}
