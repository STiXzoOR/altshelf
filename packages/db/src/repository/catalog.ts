/**
 * The hub's own view of an app, and the search over it.
 *
 * Search is spec §6's, on the snapshot's FTS5 index since 2026-09-07 (ADR 0044): a match over the catalogue's names,
 * subtitles, developers and bundle ids, ranked by the name — the app named by the words, then the ones whose name
 * begins with them — then by `bm25` with a trust boost, with a similarity pass over the catalogue's names when the
 * match found nothing. That fallback is the part that matters: a visitor who mistypes one letter otherwise gets an
 * empty page, which reads as "this app is not here" rather than "try again", and the catalogue is full of names
 * nobody spells right the first time.
 *
 * `unicode61` folding rather than a stemmer: the catalogue is written in many languages and an English stemmer
 * mangles most of them.
 */
import { and, desc, eq, inArray, type SQL, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/sqlite-core'
import { type Label, WARNING_LABELS } from '@altshelf/constants/labels'
import { betterCarrier } from '../carrier-order.ts'
import type { Db } from '../database.ts'
import { appsTable } from '../schema/apps.ts'
import { type CatalogRow, catalogTable } from '../schema/catalog.ts'
import { FLAGS } from '../schema/enums.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'
import { versionsTable } from '../schema/versions.ts'
import { isDatedByNow, newestFirst } from './latest-date.ts'
import { listingLabels } from './listing-labels.ts'
import { lastRunAt, silentSources } from './reached.ts'
import { inScope, overlaps, type StoreScope } from './scope.ts'
import { matches, matchesByName, similarBundleIds, similarNames, termsOf } from './similar.ts'
import { sourceColumns } from './source-columns.ts'
import { sourceContents, sources } from './sources.ts'
import { archiveUrl } from './versions.ts'

/** The numbers strip: listed sources, catalogue rows, and when a run last read any feed (`null` before the first). */
export interface Stats {
  sources: number
  apps: number
  lastIndexedAt: Date | null
}

/** Some of the catalogue's rows: how many, and after how many. */
export interface CatalogPart {
  limit: number
  offset: number
}

/** An app, and the date its feed gives its newest version. */
export interface AppChange {
  bundleId: string
  changedAt: Date | null
}

/** One category alone, or every app but one category's: Games is a page of its own, and Apps is the rest. */
export type CategoryScope = { only: string } | { except: string }

/**
 * Which shelf a page is asking for: the two §7.1 names over the whole catalogue, or the same two on one side of a
 * category — by release date, or `by: 'popular'` for the most carried.
 */
export type ShelfKind = 'recent' | 'popular' | (CategoryScope & { by?: 'recent' | 'popular' })

/** One page of search results, and how many matched in total. */
export interface SearchPage {
  rows: CatalogRow[]
  total: number
  /** Nothing holds what was typed, and these are only the nearest names. */
  isLoose?: true
}

/** One category and how many apps are in it, for the chips the home page offers. */
export interface CategoryCount {
  category: string
  count: number
}

/** A source that carries an app, and what it offers of it. */
export interface Carrier {
  source: SourceRow
  version: string | null
  /** Whether this is the listing whose words and artwork the canonical page shows (spec §6). */
  canonical: boolean
  /** The labels of this source's copy. */
  labels: Label[]
  /** What this source's copy can be installed by. The catalogue's own row holds every copy's between them. */
  kinds: string[]
  /** Whether its source holds an app with a marketplace identifier, and one without: each keeps some stores away. */
  hasPalApp: boolean
  hasOtherApp: boolean
  /** The archive of the newest version, or `null` when that version is not an archive or there is none. */
  downloadUrl: string | null
  /** Bytes, of the newest version. */
  size: number | null
}

/** How a page of results is ordered. Relevance is the default, and the only one that reads the query. */
export type SearchSort = 'relevance' | 'sources' | 'recent' | 'name'

/**
 * Which half of spec §6's search to run.
 *
 * `text` is the indexed tsquery match. `fuzzy` is the trigram fallback, which cannot use an index — written as a
 * function call rather than as `<%`, because that operator's threshold is a session setting and the HTTP driver
 * has no session — so it reads the whole table. `both` is the union, and is what a direct caller gets. `all` is
 * no text condition at all: the whole catalogue under the filters and the sort, which is what an empty query means
 * (§19.7 — the Apps tab is never empty).
 */
export type SearchMatch = 'text' | 'fuzzy' | 'both' | 'all'

export interface SearchFilters {
  match?: SearchMatch
  category?: string
  /** A category to leave out. An app no run has filed is in none, so it stays. */
  except?: string
  /** Lower is better; 1 means developer or official only. */
  maxTrustRank?: number
  /** The kinds one client can install, so a filter by store is a filter by what it can actually offer. */
  kinds?: readonly string[]
  /** The source id, resolved from a slug by the caller: the catalogue row carries ids and not slugs. */
  sourceId?: string
  flags?: readonly string[]
  sort?: SearchSort
  /** When the catalogue was last indexed. An app dated after it is a mistake, and sorts with the undated ones. */
  now?: Date | null
  limit?: number
  offset?: number
  /**
   * The bundle ids the typo pass offered, when `match` is `fuzzy`. The pass runs in TypeScript over the catalogue's
   * names (`similar.ts`), so the query filters by what it found rather than scoring rows itself.
   */
  bundleIds?: readonly string[]
  /** Whether relevance is the order of `bundleIds`, the nearest name first. */
  byCloseness?: boolean
}

/** How many sources carry an app that most readers know. */
const WIDELY_CARRIED = 10

/** The catalogue under a second name, for an app's other version. */
const twin = alias(catalogTable, 'twin')
type CatalogColumns = typeof catalogTable | typeof twin

/**
 * What a feed can carry in front of a name without anybody seeing it: spaces, and the marks that say which way text runs or
 * where a line may break.
 */
const INVISIBLE =
  ' \t\u00A0\u00AD\u200B\u200C\u200D\u200E\u200F\u202A\u202B\u202C\u202D\u202E\u2060\u2066\u2067\u2068\u2069\uFEFF'

/**
 * As a reader looks a name up, whatever its capitals. SQLite folds ASCII alone, so a name that begins with an accented
 * letter stands after Z; none does yet, and milestone 4e records it.
 */
const BY_NAME = sql`ltrim(${catalogTable.name}, ${INVISIBLE}) collate nocase asc`

/** The condition a row meets inside the scope. An app no run has filed yet is in no category, so it is not excepted. */
const inCategory = (category: CategoryScope | undefined, app: CatalogColumns = catalogTable): SQL | undefined => {
  if (category === undefined) {
    return undefined
  }

  return 'only' in category ? eq(app.category, category.only) : sql`${app.category} is not ${category.except}`
}

/** By how many sources carry the app, then by the most trusted of them, then by date. */
const mostCarried = (newest: SQL): SQL[] => [
  desc(catalogTable.sourceCount),
  sql`${catalogTable.minTrustRank} asc`,
  newest
]

const beta = alias(appsTable, 'beta')
const finished = alias(appsTable, 'finished')

/**
 * Whether an app may lead this page for this store: a card needs a screenshot, and a reader something to install.
 *
 * Featured is the hub's own recommendation, so it is never an app with a label that warns. A row no run has labelled is
 * judged by its carriers' joined flags, as `catalogLabels` does.
 */
export const mayLead = (
  app: CatalogColumns,
  category: CategoryScope | undefined,
  scope: StoreScope | undefined
): SQL | undefined =>
  and(
    sql`json_type(${app.screenshots}) = 'array' and json_array_length(${app.screenshots}) > 0`,
    sql`case when ${app.labels} is null then not ${overlaps(app.flags, FLAGS)} else not ${overlaps(app.labels, WARNING_LABELS)} end`,
    inCategory(category, app),
    inScope(app.kinds, scope)
  )

/**
 * Whether the recommended copy is a beta that its own source lists beside the finished app, under the same name.
 *
 * AltStore's feed does: the two are one app to a reader, and a page that leads with both leads with it twice. Where the
 * finished app may not lead, because the reader's store cannot install it, say, the beta may.
 */
export const isSecondOfTwo = (category: CategoryScope | undefined, scope: StoreScope | undefined): SQL => sql`exists (
  select 1 from ${appsTable} as beta inner join ${appsTable} as finished
    on ${finished.sourceId} = ${beta.sourceId} and ${finished.name} = ${beta.name} and ${finished.beta} = 0
    inner join ${catalogTable} as twin on ${twin.bundleId} = ${finished.bundleId}
  where ${beta.sourceId} = ${catalogTable.canonicalSourceId}
    and ${beta.bundleId} = ${catalogTable.bundleId} and ${beta.beta} = 1
    and ${mayLead(twin, category, scope)}
)`

function searchConditions(query: string, filters: SearchFilters) {
  const match = filters.match ?? 'both'
  const fuzzy = () =>
    filters.bundleIds === undefined || filters.bundleIds.length === 0
      ? sql`1 = 0`
      : inArray(catalogTable.bundleId, [...filters.bundleIds])

  const conditions =
    match === 'all'
      ? []
      : [match === 'text' ? matches(query) : match === 'fuzzy' ? fuzzy() : sql`(${matches(query)} or ${fuzzy()})`]
  if (filters.category !== undefined) {
    conditions.push(eq(catalogTable.category, filters.category))
  }
  if (filters.except !== undefined) {
    conditions.push(sql`${catalogTable.category} is not ${filters.except}`)
  }
  if (filters.maxTrustRank !== undefined) {
    conditions.push(sql`${catalogTable.minTrustRank} <= ${filters.maxTrustRank}`)
  }
  if (filters.kinds !== undefined && filters.kinds.length > 0) {
    // Overlap rather than containment: an app offering an `.ipa` and a PAL directory matches a reader filtered to
    // either client, because either one can install it.
    conditions.push(overlaps(catalogTable.kinds, filters.kinds))
  }
  if (filters.sourceId !== undefined) {
    conditions.push(sql`exists (select 1 from json_each(${catalogTable.sourceIds}) where value = ${filters.sourceId})`)
  }
  if (filters.flags !== undefined && filters.flags.length > 0) {
    conditions.push(overlaps(catalogTable.flags, filters.flags))
  }

  return conditions
}

/**
 * Text relevance first, then the trust boost, then how close the name is.
 *
 * A community source's exact match should still beat an official source's near miss, which is why rank leads.
 * `recent` and `name` are what a reader asks for when relevance is not what they are choosing on, and both fall
 * back to relevance so two apps released the same day come back in a stable order.
 */
function searchOrder(query: string, sort: SearchSort, match: SearchMatch, now?: Date | null): SQL[] {
  const newest = newestFirst(now)
  if (sort === 'sources') {
    return [...mostCarried(newest), sql`${catalogTable.bundleId}`]
  }

  // Without words there is no relevance to rank by: newest first is what a reader browsing a catalogue expects, and
  // the name breaks the tie so two apps released the same day come back in a stable order.
  if (match === 'all') {
    // The id last, so a page of the list never repeats an app of the page before it.
    const id = sql`${catalogTable.bundleId}`

    return sort === 'name' ? [BY_NAME, newest, id] : [newest, BY_NAME, id]
  }

  const relevance = [
    // The app named by the words first, then the ones whose name begins with them, and only then the rank by how
    // often the words occur: an edition that names the app in its name, its subtitle and its bundle id outranked
    // the app itself, which the App Store never does (2026-09-07). `substr` rather than `like`, so a `%` a reader
    // typed is a character and not a wildcard.
    sql`(lower(${catalogTable.name}) = lower(${query})) desc`,
    sql`(substr(lower(${catalogTable.name}), 1, length(${query})) = lower(${query})) desc`,
    // A name that holds the words before a line about the app that does.
    sql`${matchesByName(query)} desc`,
    sql`${catalogTable.minTrustRank} asc`,
    // Half a word begins many names, and "sp" is Spotify to most readers. A name in four sources says no more than
    // one in three, so only many counts, and then the shorter name.
    sql`(${catalogTable.sourceCount} >= ${WIDELY_CARRIED}) desc`,
    sql`length(${catalogTable.name}) asc`,
    sql`${catalogTable.bundleId}`
  ]

  if (sort === 'recent') {
    return [newest, ...relevance]
  }
  if (sort === 'name') {
    return [BY_NAME, ...relevance]
  }
  return relevance
}

/** The place of a row in the typo pass's own order, which SQL cannot work out for itself. */
const closeness = (bundleIds: readonly string[]): SQL =>
  sql`(select key from json_each(${JSON.stringify(bundleIds)}) where value = ${catalogTable.bundleId})`

export const catalog = {
  async byBundleId(db: Db, bundleId: string): Promise<CatalogRow | undefined> {
    const rows = await db.select().from(catalogTable).where(eq(catalogTable.bundleId, bundleId)).limit(1)
    return rows[0]
  },

  /**
   * A home shelf.
   *
   * `recent` is what has been released, so an app the feed never dated sorts last rather than first — Postgres
   * puts nulls first in a descending order, which would fill the shelf with apps nobody has dated. `popular` has
   * no download figures to read, because no feed publishes any: how many sources carry an app is the only signal
   * the catalogue actually holds, and trust breaks the tie.
   *
   * `now` is when the catalogue was last indexed. A shelf by date leaves out what is dated after it, and any other takes
   * such an app for one without a date.
   */
  async shelf(db: Db, kind: ShelfKind, limit: number, scope?: StoreScope, now?: Date | null): Promise<CatalogRow[]> {
    const popular = kind === 'popular' || (typeof kind === 'object' && kind.by === 'popular')
    const newest = newestFirst(now)
    const order = popular ? mostCarried(newest) : [newest, catalogTable.bundleId]

    return db
      .select()
      .from(catalogTable)
      .where(
        and(
          typeof kind === 'object' ? inCategory(kind) : undefined,
          popular ? undefined : isDatedByNow(now),
          inScope(catalogTable.kinds, scope)
        )
      )
      .orderBy(...order)
      .limit(limit)
  },

  /** The emulators among the games (CONTEXT.md — Emulator), the most carried first. */
  async emulators(db: Db, limit: number, scope?: StoreScope, now?: Date | null): Promise<CatalogRow[]> {
    return db
      .select()
      .from(catalogTable)
      .where(
        and(eq(catalogTable.emulator, true), eq(catalogTable.category, 'games'), inScope(catalogTable.kinds, scope))
      )
      .orderBy(...mostCarried(newestFirst(now)), catalogTable.bundleId)
      .limit(limit)
  },

  /**
   * The featured shelf: the catalogue's own choice, never a source's (CONTEXT.md — Featured).
   *
   * An app whose canonical listing carries at least one screenshot and no label that warns, most trusted first and then
   * newest. The
   * catalogue row carries the canonical listing's screenshots, so no join to `apps` is needed; the join to the
   * source is what keeps a blocked source's app off the front page, which is the rule every read holds. A
   * page about one side of the catalogue names it; a reader's store narrows it to what it can install.
   * A beta gives way to the finished app its source lists under the same name, where that one may lead.
   */
  async featured(
    db: Db,
    limit: number,
    category?: CategoryScope,
    scope?: StoreScope,
    now?: Date | null
  ): Promise<CatalogRow[]> {
    const rows = await db
      .select({ row: catalogTable })
      .from(catalogTable)
      .innerJoin(
        sourcesTable,
        and(eq(sourcesTable.id, catalogTable.canonicalSourceId), eq(sourcesTable.blocked, false))
      )
      .where(and(mayLead(catalogTable, category, scope), sql`not ${isSecondOfTwo(category, scope)}`))
      .orderBy(sql`${catalogTable.minTrustRank} asc`, newestFirst(now), catalogTable.bundleId)
      .limit(limit)

    return rows.map((entry) => entry.row)
  },

  /**
   * How much the catalogue holds and how fresh it is: the home page's numbers strip (§19.7).
   *
   * Sources are the listed ones — a blocked source is invisible to every read — and apps are catalogue rows, so an
   * app counts once however many sources carry it. The date is `sources.lastIndexedAt`'s answer, read here so the
   * three numbers a page shows together come from one place.
   */
  async stats(db: Db): Promise<Stats> {
    const [sourceRows, appRows, lastIndexedAt] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)` })
        .from(sourcesTable)
        .where(eq(sourcesTable.blocked, false)),
      db.select({ count: sql<number>`count(*)` }).from(catalogTable),
      sources.lastIndexedAt(db)
    ])

    return { sources: sourceRows[0]?.count ?? 0, apps: appRows[0]?.count ?? 0, lastIndexedAt }
  },

  /**
   * A part of the catalogue as the sitemap lists it: every app by its id, and when its newest version came out.
   *
   * By id, so that an update moves no app from one file of the sitemap to another.
   */
  async changes(db: Db, part: CatalogPart): Promise<AppChange[]> {
    return db
      .select({ bundleId: catalogTable.bundleId, changedAt: catalogTable.latestDate })
      .from(catalogTable)
      .orderBy(catalogTable.bundleId)
      .limit(part.limit)
      .offset(part.offset)
  },

  /**
   * Every category with something in it, largest first. A category with no apps is not a chip worth offering, and
   * under a reader's store the something has to be installable there.
   */
  async categories(db: Db, scope?: StoreScope, category?: CategoryScope): Promise<CategoryCount[]> {
    const rows = await db
      .select({ category: catalogTable.category, count: sql<number>`count(*)` })
      .from(catalogTable)
      .where(and(sql`${catalogTable.category} is not null`, inCategory(category), inScope(catalogTable.kinds, scope)))
      .groupBy(catalogTable.category)
      .orderBy(sql`count(*) desc`, catalogTable.category)

    return rows.map((row) => ({ category: row.category ?? '', count: row.count }))
  },

  /**
   * Every source carrying a bundle id, the canonical one first and the others in the order it was chosen by: a store that
   * cannot take the canonical copy is handed the first that it can.
   *
   * The join to `sources` filters `blocked`, which is why this is a repository function rather than a page query:
   * a caller reading `catalog.sourceIds` directly would list a source that asked to be removed.
   */
  async carriers(db: Db, bundleId: string): Promise<Carrier[]> {
    const entry = await this.byBundleId(db, bundleId)
    if (entry === undefined) {
      return []
    }

    const rows = await db
      .select({ source: sourceColumns, contents: sourceContents, app: appsTable, newest: versionsTable })
      .from(sourcesTable)
      .innerJoin(appsTable, and(eq(appsTable.sourceId, sourcesTable.id), eq(appsTable.bundleId, bundleId)))
      // Position 0 is the newest: the writer numbers a feed's versions in the feed's own order.
      .leftJoin(
        versionsTable,
        and(
          eq(versionsTable.sourceId, sourcesTable.id),
          eq(versionsTable.bundleId, bundleId),
          eq(versionsTable.position, 0)
        )
      )
      .where(and(inArray(sourcesTable.id, entry.sourceIds), eq(sourcesTable.blocked, false)))

    const byRule = betterCarrier(await silentSources(db), await lastRunAt(db))

    return rows
      .toSorted(byRule)
      .map((row) => ({
        source: row.source,
        version: row.app.latestVersion,
        canonical: row.source.id === entry.canonicalSourceId,
        labels: listingLabels(row.app, row.source),
        kinds: row.app.kinds,
        ...row.contents,
        downloadUrl: row.newest === null ? null : archiveUrl(row.newest),
        size: row.app.size
      }))
      .sort((left, right) => Number(right.canonical) - Number(left.canonical))
  },

  async search(db: Db, query: string, filters: SearchFilters): Promise<CatalogRow[]> {
    const trimmed = query.trim()
    const match = filters.match ?? 'both'
    if (termsOf(trimmed).length === 0 && match !== 'all') {
      return []
    }

    // A caller asking for the typo half without having run the pass gets it run here, so `search` on its own means
    // what it always did: the indexed match or a near miss. `searchPage` supplies its own and pays for it once.
    const resolved =
      (match === 'both' || match === 'fuzzy') && filters.bundleIds === undefined
        ? { ...filters, bundleIds: await similarBundleIds(db, trimmed) }
        : filters

    return db
      .select()
      .from(catalogTable)
      .where(and(...searchConditions(trimmed, resolved)))
      .orderBy(
        ...(resolved.byCloseness === true && (resolved.sort ?? 'relevance') === 'relevance'
          ? [closeness(resolved.bundleIds ?? [])]
          : searchOrder(trimmed, resolved.sort ?? 'relevance', match, resolved.now))
      )
      .limit(resolved.limit ?? 50)
      .offset(resolved.offset ?? 0)
  },

  /**
   * One page of results and how many there are, with the trigram fallback paid for only when it is needed.
   *
   * The two halves of spec §6's search cost wildly different amounts: the tsquery match is an index lookup and
   * counting it over two hundred thousand rows takes three milliseconds, where the trigram half has no index it
   * can use and takes four hundred. Running them as one `or` makes every search pay for the typo case.
   *
   * So the text match decides. If it found anything at all, that is the answer; only a query that matched no text
   * at all — which is what a typo looks like — falls through to the fallback, and pays for it.
   */
  async searchPage(db: Db, query: string, filters: SearchFilters): Promise<SearchPage> {
    if (query.trim() === '') {
      const everything: SearchFilters = { ...filters, match: 'all' }
      const total = await this.searchTotal(db, query, everything)
      return { rows: total === 0 ? [] : await this.search(db, query, everything), total }
    }

    if (termsOf(query).length === 0) {
      return { rows: [], total: 0 }
    }

    const textTotal = await this.searchTotal(db, query, { ...filters, match: 'text' })
    if (textTotal > 0) {
      return { rows: await this.search(db, query, { ...filters, match: 'text' }), total: textTotal }
    }

    // Nothing matched the index, which is what a typo looks like: the similarity pass reads the catalogue's names
    // and offers what the reader probably meant (§6, `similar.ts`).
    const similar = await similarNames(db, query)
    const fuzzy: SearchFilters = { ...filters, match: 'fuzzy', bundleIds: similar.bundleIds }
    const total = await this.searchTotal(db, query, fuzzy)
    if (total === 0) {
      return { rows: [], total }
    }

    // Asked under the reader's filters: a name in another store is no answer to this search.
    const holding = await this.searchTotal(db, query, { ...fuzzy, bundleIds: similar.holding })
    if (holding > 0) {
      return { rows: await this.search(db, query, fuzzy), total }
    }

    return { rows: await this.search(db, query, { ...fuzzy, byCloseness: true }), total, isLoose: true }
  },

  /**
   * How many rows the same search matched, ignoring the page.
   *
   * The page says "42 apps" and shows ten of them, and the infinite list needs to know when to stop asking. A
   * count is a different query from a page of rows; it is here so the two cannot disagree about what matched.
   */
  async searchTotal(db: Db, query: string, filters: SearchFilters): Promise<number> {
    const trimmed = query.trim()
    if (termsOf(trimmed).length === 0 && (filters.match ?? 'both') !== 'all') {
      return 0
    }

    const resolved =
      ((filters.match ?? 'both') === 'both' || filters.match === 'fuzzy') && filters.bundleIds === undefined
        ? { ...filters, bundleIds: await similarBundleIds(db, trimmed) }
        : filters

    const rows = await db
      .select({ count: sql<number>`count(*)` })
      .from(catalogTable)
      .where(and(...searchConditions(trimmed, resolved)))

    return rows[0]?.count ?? 0
  }
}
