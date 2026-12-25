/**
 * What the hub's own pages read, as opposed to one source's storefront.
 *
 * `data/types.ts` holds the composites a storefront needs; these are the ones that only exist across sources —
 * a shelf, a directory page, an app as the catalogue knows it rather than as one publisher lists it. They live
 * apart for the same reason the two seams do: single-source mode has to satisfy the storefront's interface and
 * has no answer to any of these (ADR 0038).
 */
import type { CarrierView, Flag, Listing, Screenshot, SourceView, StoreId, Trust } from '@altshelf/constants/catalog'
import type { CategoryScope } from '@altshelf/db/repository/catalog'
import type { HealthReason } from '@/modules/hub/health-reasons'
import type { StoreFilter } from '@/modules/shell/preferences'
import type { LocalizedBag, NewsItem, VersionView } from './types.ts'

export type { CategoryScope }

/**
 * One row of a front page (§19.7).
 *
 * A discriminated union rather than a string id a page has to parse: the three fixed shelves — featured, what is
 * new, what the most sources carry — and one per category that fills a shelf, which needs to say which category.
 */
export type Shelf =
  | { kind: 'featured' | 'recent' | 'popular'; listings: readonly Listing[] }
  | { kind: 'category'; category: string; listings: readonly Listing[] }

/**
 * One category's page beside its list (redesign §5): how many apps it has, its featured apps, the first of which is the
 * hero, what the most sources carry in it, and the sources that carry the most of it. `null` for a category nothing is in.
 */
export interface CategoryFront {
  category: string
  /** Under the reader's store, which can be none. */
  total: number
  featured: readonly Listing[]
  popular: readonly Listing[]
  sources: readonly SourceView[]
}

/** The numbers strip on the home page: how much the catalogue holds, and how fresh it is. */
export interface Stats {
  sources: number
  apps: number
  /** When a run last read any feed successfully, as an ISO instant; `null` before the first run. */
  lastIndexedAt: string | null
}

/** A source the last run could not read. */
interface FailingSource {
  source: SourceView
  /** When it was last read, as an ISO instant; `null` for one that never was. */
  since: string | null
  reason: HealthReason
}

/** How the sources are doing. No stored error is in it, which would hold an address or a status code. */
export interface HealthReport {
  /** When a run last asked any source, as an ISO instant; `null` before the first run. */
  checkedAt: string | null
  /** Every listed source, one no run has asked yet included, which is in neither of the other two. */
  total: number
  working: number
  /** The newest failure first, and the ones that were never read last. */
  failing: readonly FailingSource[]
}

/** A page of the catalogue, and the day what it is about last changed, as `2026-09-01`, where that is known. */
export interface Change {
  id: string
  changed?: string
}

export interface CatalogPart {
  limit: number
  offset: number
}

/** One category and how many apps are in it, for the chips the home page offers. */
export interface CategoryCount {
  id: string
  count: number
}

/** One page of the sources directory, and how many there are in total. */
export interface DirectoryPage {
  sources: readonly SourceView[]
  total: number
}

/**
 * One app as the catalogue knows it: the canonical listing's words and artwork, and everyone who carries it.
 *
 * Deliberately not `AppDetail`. That one is a source's listing of an app and belongs to a storefront; this is the
 * app itself, and its `carriers` are the thing a hub page exists to show.
 */
export interface CanonicalApp {
  listing: Listing
  /** The category the index run decided, which is the one whose page has the app. The listing's is its feed's. */
  category?: string
  description?: string
  tint?: string
  /** The version the canonical source offers, for the ribbon at the top of the page. */
  latest?: VersionView
  /** The publisher's words by locale, so the page can render the one matching the request and say which it is. */
  localized: LocalizedBag
  screenshots: readonly Screenshot[]
  /** How many versions the canonical source lists. */
  versionCount: number
  /** What it may ask for, as in `AppDetail`. */
  privacy: Readonly<Record<string, string>>
  /** Whether Games lists it among the emulators (CONTEXT.md). */
  isEmulator: boolean
  /** When the canonical source was last read, as an ISO instant. Only where it no longer can be, and once was. */
  lastReachedAt?: string
  carriers: readonly CarrierView[]
}

/** One news item, and the source that published it. */
export interface HubNewsItem extends NewsItem {
  sourceSlug: string
  sourceName: string
  /** The source as a view, so a card without a picture can stand its icon on the tint (2026-09-07). */
  source: SourceView
  /** The app the item names, as its source lists it — the lockup under the card (§19.7). */
  listing?: Listing
}

/** What the address of one news item is made of. */
interface StoryAddress {
  slug: string
  /** The feed's own identifier. */
  id: string
}

/** A story as the sitemap names it. */
export interface StoryChange extends StoryAddress {
  /** Its day, `YYYY-MM-DD`, where it has one that is not still to come. */
  changed?: string
}

/** One news item for its own page. */
export interface HubStory extends HubNewsItem {
  /** The slug of the item's own source, where its copy does; without it the app is got as the catalogue recommends. */
  getFrom?: string
  /** Where the story is first: at the source News credits, of all that carry it. Its own source and id for most. */
  original: StoryAddress
}

/**
 * Today, chosen by rule from what the feeds publish (redesign spec §7.6). A card nothing qualifies for is absent, and
 * nothing here is chosen by the moment the page is rendered. Every app on a card is one that some store installs.
 */
export interface TodayFront {
  /** The UTC day of the last index run, which picks the cards. `null` before the first, and then there are none. */
  day: string | null
  /** A news item with a picture, and the app it is about, in the item's colour, or the app's, or the source's. Never mature. */
  feature?: {
    item: HubNewsItem
    listing: Listing
    /** The slug of the item's own source, where its copy does; without it the app is got as the catalogue recommends. */
    getFrom?: string
    tint?: string
  }
  /** One source and the apps it puts first. Never mature. */
  spotlight?: {
    source: SourceView
    headerUrl: string
    tint?: string
    /** What the source says of itself, in its own words. */
    line?: string
    featured: readonly Listing[]
  }
  /** An app that may lead a page, with a subtitle to be its headline. Never one that stands on another card. */
  app?: Listing
  /**
   * Three to five apps of another source: the ones it features, or its newest when it features too few, and then nobody
   * chose them. Never mature, never the feature's or the spotlight's source, and none that stands on another card.
   */
  picks?: { source: SourceView; listings: readonly Listing[]; isOwnChoice: boolean }
  newAndUpdated: readonly Listing[]
  /** What the most sources carry. */
  popular: readonly Listing[]
  topSources: readonly SourceView[]
  news: readonly HubNewsItem[]
}

/** A page of search results, and where the next one starts. */
export interface SearchResult {
  listings: readonly Listing[]
  total: number
  /** `null` at the end, which is how the infinite list knows to stop asking. */
  nextOffset: number | null
  /** No name holds what was typed, and the listings are only the nearest names, the closest first. */
  isLoose?: true
  /** The sources whose name or line holds it: on the first page of a search for words alone, and absent otherwise. */
  sources?: readonly SourceView[]
  sourcesTotal?: number
}

/** Everything §7.4 lets a visitor narrow a search by. */
export interface SearchQuery {
  q: string
  store?: StoreId
  category?: string
  /** A category to leave out: Apps lists everything but games. */
  except?: string
  source?: string
  flags?: readonly Flag[]
  trust?: Trust
  sort?: 'relevance' | 'sources' | 'recent' | 'name'
  offset?: number
  limit?: number
}

/** How many sources one page of the directory lists: the seam pages by it, and the page paginates by it. */
export const DIRECTORY_PAGE_SIZE = 24

/** How many emulators their page lists. It has no second page, and a rule that took every game for one stops here. */
export const EMULATORS_LIMIT = 200

/** What the directory page is asked for. */
export interface DirectoryQuery {
  trust?: Trust
  /** What a reader typed: every word is in the name or the line of what it finds. */
  query?: string
  /** A store's own first, then those a store vouches for, then the rest, on whichever page. */
  isTiered?: boolean
  /** One-based, because it comes from a URL a visitor can read. */
  page: number
}

/**
 * Everything the hub asks about the catalogue as a whole.
 *
 * Every question here is one a single-source deployment has no answer to, which is why it is a second interface
 * beside `CatalogRepository` rather than five more methods on it.
 */
export interface HubRepository {
  /** Every read that answers with listings, sources, news or counts takes the reader's store (ADR 0043). */
  today(store: StoreFilter): Promise<TodayFront>
  /** The whole catalogue's shelves, or one side's: Apps is everything but games, and Games only them. */
  shelves(store: StoreFilter, scope?: CategoryScope): Promise<readonly Shelf[]>
  /** The emulators in Games, the most carried first. */
  emulators(store: StoreFilter, limit: number): Promise<readonly Listing[]>
  categoryFront(category: string, store: StoreFilter): Promise<CategoryFront | null>
  categories(store: StoreFilter): Promise<readonly CategoryCount[]>
  directory(query: DirectoryQuery, store: StoreFilter): Promise<DirectoryPage>
  /** How many sources the whole directory has for a store, without reading any. */
  directoryTotal(store: StoreFilter): Promise<number>
  /** `null` when no source visible to this deployment carries the bundle id. */
  canonicalApp(bundleId: string): Promise<CanonicalApp | null>
  versions(bundleId: string): Promise<readonly VersionView[]>
  news(limit: number, store: StoreFilter): Promise<readonly HubNewsItem[]>
  /** One item, by its source's slug and the feed's own identifier; `null` when no visible source published it. */
  story(slug: string, id: string, store: StoreFilter): Promise<HubStory | null>
  search(query: SearchQuery): Promise<SearchResult>
  /** When a run last read any feed successfully, as an ISO instant. `null` on a deployment nothing has indexed. */
  lastIndexedAt(): Promise<string | null>
  /** What a page measures an item's date against: `lastIndexedAt`, or what stands in for it under test. */
  instant(): Promise<Date | null>
  /** Every app by its bundle id, in parts, and when each last changed. The sitemap's read, and nothing else's. */
  appChanges(part: CatalogPart): Promise<readonly Change[]>
  /** Every source's slug by the identity of its feed's address (`@altshelf/core/source-id`). */
  sourceIds(): Promise<Readonly<Record<string, string>>>
  /** Every source that has apps, by its slug, and when its feed last changed. */
  sourceChanges(): Promise<readonly Change[]>
  /** Every source that has news, by its slug, and the day of its newest story. */
  sourceNewsChanges(): Promise<readonly Change[]>
  /** Every story once, at its one address, and its day. */
  storyChanges(): Promise<readonly StoryChange[]>
  /** The home page's top sources, in the directory's order (§19.7). */
  topSources(limit: number, store: StoreFilter): Promise<readonly SourceView[]>
  /** The numbers strip. Cached under `catalog`, unlike `lastIndexedAt`, which the health route reads live. */
  stats(): Promise<Stats>
  /** Which sources could not be read, whatever store the reader has: it is about the sources and not their apps. */
  health(): Promise<HealthReport>
}
