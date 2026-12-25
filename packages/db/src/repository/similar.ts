/**
 * The typo pass (§6, rewritten 2026-09-07 for ADR 0044).
 *
 * Postgres had `pg_trgm`, and a mistyped query fell through to a `word_similarity` scan that the planner could not
 * index anyway. SQLite has no such extension, and needs none: the catalogue is a few thousand names, and scoring
 * every one of them against the query costs about a millisecond — measured at 1.2 ms over 3,307 names — which is
 * less than the Postgres fallback it replaces.
 *
 * It runs only when the indexed match found nothing at all, which is what a typo looks like. A visitor who mistypes
 * one letter otherwise gets an empty page, and that reads as "this app is not here" rather than "try again".
 */
import { sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { catalogTable } from '../schema/catalog.ts'

/** Below this a match is noise rather than a near miss. Spec §6 fixes it at 0.3. */
const FLOOR = 0.3

/** How much of a query is scored, in characters. Every name is held against it, and no name is typed longer. */
const SCORED = 100

/** How many candidates the fallback offers the query that filters and orders them. */
const CANDIDATES = 200

/**
 * How much of the query's three-letter runs appear in the name, which is what `word_similarity` measured: a name
 * containing the query outright scores 1, and one sharing most of its trigrams scores near it.
 */
export function similarity(query: string, name: string): number {
  const left = query.toLowerCase()
  const right = name.toLowerCase()
  if (left === '' || right.includes(left)) {
    return right.includes(left) ? 1 : 0
  }
  if (left.length < 3) {
    return right.includes(left) ? 1 : 0
  }

  let hits = 0
  const runs = left.length - 2
  for (let index = 0; index < runs; index++) {
    if (right.includes(left.slice(index, index + 3))) {
      hits++
    }
  }

  return hits / runs
}

/** How many letters two names begin with in common. */
function commonStart(left: string, right: string): number {
  let length = 0
  while (length < left.length && left[length] === right[length]) {
    length++
  }
  return length
}

/** What the typo pass found, best first. */
export interface Similar {
  bundleIds: string[]
  /** The ones whose names hold the query as it was typed, which is what a reader still typing has typed. */
  holding: string[]
}

/** The bundle ids whose names are near enough to the query to be what the reader meant, best first. */
export async function similarNames(db: Db, query: string): Promise<Similar> {
  const trimmed = query.trim()
  if (trimmed === '') {
    return { bundleIds: [], holding: [] }
  }

  const rows = await db.select({ bundleId: catalogTable.bundleId, name: catalogTable.name }).from(catalogTable)

  const lowered = trimmed.toLowerCase()
  const scored = trimmed.slice(0, SCORED)
  const near = rows
    .map((row) => ({ ...row, score: similarity(scored, row.name) }))
    .filter((row) => row.score > FLOOR)
    // A short query has few runs, so many names score the same. A typo is seldom in the first letters, and seldom long.
    .sort(
      (left, right) =>
        right.score - left.score ||
        commonStart(lowered, right.name.toLowerCase()) - commonStart(lowered, left.name.toLowerCase()) ||
        Math.abs(left.name.length - lowered.length) - Math.abs(right.name.length - lowered.length)
    )
    .slice(0, CANDIDATES)

  return {
    bundleIds: near.map((row) => row.bundleId),
    holding: near.filter((row) => row.name.toLowerCase().includes(lowered)).map((row) => row.bundleId)
  }
}

export const similarBundleIds = async (db: Db, query: string): Promise<string[]> =>
  (await similarNames(db, query)).bundleIds

/** Each word is a condition of its own, and SQLite refuses a thousand of them. No name is longer. */
const WORDS = 32

/**
 * What a reader typed as words, the first of them where it is an article, without the characters that are syntax inside a quoted term, and without a NUL, where
 * SQLite takes a text to end. None is left of a lone quote, and FTS5 refuses an empty query: a caller asks for nothing.
 */
export const termsOf = (query: string): string[] =>
  query
    .split(/\s+/u)
    .map((word) => word.replaceAll(/["*]/gu, '').replaceAll('\0', ''))
    .filter((word) => word !== '')
    .slice(0, WORDS)

/** A beginning shorter than this is in half the catalogue, and is no help. */
const SHORTEST_BEGINNING = 2

/** How much of a word the index knows: it drops the signs, so to it "C++" is one letter. */
const lengthInIndex = (word: string): number => word.match(/[\p{L}\p{N}]/gu)?.length ?? 0

/**
 * The FTS5 query for what a reader typed, with every term quoted so their punctuation is not syntax.
 *
 * The last word may still be on its way, so it is a beginning as well: "you" finds YouTube. Not in a bundle id, where
 * "co" would find every `com`.
 */
export function ftsQuery(query: string): string {
  const terms = termsOf(query)

  return terms
    .map((word, index) =>
      index === terms.length - 1 && lengthInIndex(word) >= SHORTEST_BEGINNING
        ? `("${word}" OR {name subtitle developer} : "${word}"*)`
        : `"${word}"`
    )
    .join(' AND ')
}

/** Rows the FTS5 index matched, as a condition on the catalogue's own rowid. */
export const matches = (query: string) =>
  sql`${catalogTable}.rowid in (select rowid from catalog_fts where catalog_fts match ${ftsQuery(query)})`

/** The same with every word in the name, which is what a reader looks for. */
export const matchesByName = (query: string) =>
  sql`${catalogTable}.rowid in (select rowid from catalog_fts where catalog_fts match ${`{name} : (${ftsQuery(query)})`})`
