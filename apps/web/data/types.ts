/**
 * What a whole page reads, as opposed to what a card takes.
 *
 * `@altshelf/constants/catalog` owns the component shapes and stays the vocabulary; these are the composites it
 * has no reason to know about, because no single component takes one. They are deliberately not Drizzle rows: a
 * row carries `etag`, `contentHash`, `nextFetchAt` and a `tsvector`, none of which a component has any business
 * seeing, and a column added upstream would otherwise arrive in a prop.
 *
 * Dates leave here as instants, never as words. `docs/patterns/localisation.md` puts formatting in the page that
 * knows the request locale, so `NewsItemView.dateLabel` is built there and not here.
 */
import type { Listing, Screenshot, SourceView } from '@altshelf/constants/catalog'
import type { Kind } from '@altshelf/core/kinds'

/**
 * One source with everything its storefront header needs.
 *
 * `SourceView` is what a card in a directory shows; this is what the page itself shows.
 */
export interface SourceDetail extends SourceView {
  subtitle?: string
  description?: string
  headerUrl?: string
  /** Canonical oklch, as the parser produced it, so it drops into a custom property unchanged. */
  tint?: string
  /** The bundle ids the publisher chose to feature, in their order. */
  featuredApps: readonly string[]
  /** Where the feed is. The add-to-client deep links are built from it. */
  feedUrl: string
}

/** One entry in an app's version history. */
export interface VersionView {
  version: string
  /** Feeds reuse a version string across builds, so this is what tells two entries apart. */
  build?: string
  /** An ISO instant. The page formats it. */
  date?: string
  notes?: string
  /** Bytes. The page words it. */
  size?: number
  minOs?: string
  kind?: Kind
}

/** What an app's own page shows, beyond the row at the top of it. */
export interface AppDetail {
  listing: Listing
  description?: string
  tint?: string
  beta: boolean
  latest?: VersionView
  screenshots: readonly Screenshot[]
  /** The keys the feed declared. `@altshelf/core/permissions` turns them into sentences. */
  entitlements: readonly string[]
  privacy: Readonly<Record<string, string>>
}

/** One news item as stored. `date` is an instant; the page turns it into `NewsItemView.dateLabel`. */
export interface NewsItem {
  id: string
  title: string
  caption?: string
  date?: string
  url?: string
  imageUrl?: string
  bundleId?: string
}
