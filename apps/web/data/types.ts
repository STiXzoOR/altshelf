/**
 * What a whole page reads, and how a row becomes one.
 *
 * `@altshelf/constants/catalog` owns the component shapes and stays the vocabulary; these are the composites it
 * has no reason to know about, because no single component takes one. They are deliberately not Drizzle rows: a
 * row carries `etag`, `contentHash`, `nextFetchAt` and a `tsvector`, none of which a component has any business
 * seeing, and a column added upstream would otherwise arrive in a prop.
 *
 * Dates leave here as instants, never as words. `docs/patterns/localisation.md` puts formatting in the page that
 * knows the request locale, so `NewsItemView.dateLabel` is built there and not here.
 */
import type { AppView, Health, Listing, Screenshot, SourceView } from '@altshelf/constants/catalog'
import type { Kind } from '@altshelf/core/kinds'
import { isMatureSource, type LabellingSource, listingLabels } from '@altshelf/db/repository/listing-labels'
import type { LabelledNews } from '@altshelf/db/repository/news'
import type { SourceDetailRow } from '@altshelf/db/repository/sources'
import { archiveUrl } from '@altshelf/db/repository/versions'
import type { AppRow } from '@altshelf/db/schema/apps'
import type { SourceRow } from '@altshelf/db/schema/sources'
import type { VersionRow } from '@altshelf/db/schema/versions'
import { failuresCovering } from '@altshelf/indexer/health'

/**
 * One source with everything its storefront header needs.
 *
 * `SourceView` is what a card in a directory shows; this is what the page itself shows.
 */
export interface SourceDetail extends SourceView {
  description?: string
  headerUrl?: string
  /** Canonical oklch, as the parser produced it, so it drops into a custom property unchanged. */
  tint?: string
  /** The bundle ids the publisher chose to feature, in their order. */
  featuredApps: readonly string[]
  /** Where the feed is. The add-to-client deep links are built from it. */
  feedUrl: string
  /** Whether any app in it is a PAL app, which decides whether Feather can add it. */
  hasPalApp: boolean
  /** Whether its artwork is blurred: a reviewer flagged it `nsfw`, or its own feed says it is. */
  sensitive: boolean
  /** When the indexer last read the feed, as an ISO instant. Absent for a source no run has reached. */
  lastIndexedAt?: string
  /** Whether it has stopped answering for good, as far as the last runs can tell. One bad day is not that. */
  isSilent: boolean
  /** The newest day it shows a sign of life: a change, a version or a story. Never later than it was read. */
  lastChangedAt?: string
  /** When it last answered with something that could be read. Only for one that no longer does, and once did. */
  lastReachedAt?: string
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
  /** The version's archive, for a client that takes the app itself. Absent for a PAL version. Never rendered. */
  downloadUrl?: string
}

/**
 * The publisher's own words, by locale.
 *
 * The parser inverts the feed's undocumented `localized*` keys from `{key: {locale: text}}` into
 * `{locale: {field: text}}` and stores the whole bag, because which entry to show depends on the request locale
 * and a cached read does not know it. `i18n/publisher-text.ts` picks one per request.
 */
export type LocalizedBag = Readonly<Record<string, Readonly<Record<string, string>>>>

/** What an app's own page shows, beyond the row at the top of it. */
export interface AppDetail {
  listing: Listing
  description?: string
  tint?: string
  beta: boolean
  latest?: VersionView
  /** How many versions its source lists. With one there is no history to read. */
  versionCount: number
  /** Whether the hub decided that it is an emulator, which is about the app and not about this copy. */
  isEmulator: boolean
  screenshots: readonly Screenshot[]
  /** What it may ask its reader for, by key. `@altshelf/core/permissions` turns them into words. */
  privacy: Readonly<Record<string, string>>
  localized: LocalizedBag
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
  /** Canonical oklch, as the parser produced it. */
  tint?: string
  /** Its source is mature, or its app is, so a reader asks for its picture. */
  sensitive?: true
}

/**
 * How long a source has to have been failing before the storefront calls it unreachable.
 *
 * Derived from the indexer's own backoff rather than written as a number, so the line a visitor sees and the line
 * a maintainer is paged about cannot drift apart. Spec §11.3 puts that line at a week.
 */
const GONE_FOR_A_WEEK = failuresCovering(7)

/**
 * What the last index run found.
 *
 * A source nobody has reached yet is `degraded` rather than `unreachable`: nothing is known to be wrong with it,
 * and claiming it is down would be a guess about a source that may be perfectly healthy.
 */
function healthOf(row: Pick<SourceRow, 'consecutiveFailures' | 'status'>): Health {
  if (row.status === 'ok') {
    return 'healthy'
  }
  return row.status === 'error' && row.consecutiveFailures >= GONE_FOR_A_WEEK ? 'unreachable' : 'degraded'
}

/** `pal` and `ipa` are the whole set; anything else in the column was written by a schema that has moved on. */
const asKinds = (values: readonly string[]): readonly Kind[] =>
  values.filter((value): value is Kind => value === 'pal' || value === 'ipa')

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A feed may list pictures and leave their addresses empty, and an empty one neither loads nor fails. */
const hasAddress = (value: unknown): value is Screenshot =>
  isRecord(value) && typeof value['url'] === 'string' && value['url'].trim() !== ''

export const asScreenshots = (value: unknown): readonly Screenshot[] =>
  Array.isArray(value) ? value.filter(hasAddress) : []

/**
 * The `localized` column, narrowed.
 *
 * A jsonb column is whatever was written into it, and this one was written by a parser reading a stranger's feed.
 * Anything that is not `{locale: {field: string}}` is dropped rather than trusted into a `lang` attribute.
 */
function toLocalizedBag(value: unknown): LocalizedBag {
  if (!isRecord(value)) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(value).flatMap((entry) => {
      if (!isRecord(entry[1])) {
        return []
      }
      const fields = Object.entries(entry[1]).filter((field): field is [string, string] => typeof field[1] === 'string')
      return fields.length === 0 ? [] : [[entry[0], Object.fromEntries(fields)]]
    })
  )
}

/**
 * The parser stores `{ entitlements, privacy }` in one column. What the system grants an app is not shown, and a feed
 * may list a whole property list here, of which only the usage descriptions are asked of a reader.
 */
function asPrivacy(permissions: unknown): Readonly<Record<string, string>> {
  const privacy = isRecord(permissions) ? permissions['privacy'] : undefined
  if (!isRecord(privacy)) {
    return {}
  }
  return Object.fromEntries(
    Object.entries(privacy).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[0].endsWith('UsageDescription')
    )
  )
}

export function toSourceView(row: SourceRow): SourceView {
  return {
    slug: row.slug,
    // A source no run has reached has no name of its own yet. Its slug is permanent and readable, which is more
    // than an empty heading offers.
    name: row.name ?? row.slug,
    ...(row.subtitle === null ? {} : { subtitle: row.subtitle }),
    ...(row.iconUrl === null ? {} : { iconUrl: row.iconUrl }),
    trust: row.trust,
    flags: row.flags,
    ...(isMatureSource(row) ? { sensitive: true } : {}),
    health: healthOf(row),
    appCount: row.appCount,
    ...(row.website === null ? {} : { website: row.website })
  }
}

export function toSourceDetail(row: SourceDetailRow, lastReachedAt?: string): SourceDetail {
  return {
    ...toSourceView(row),
    ...(row.description === null ? {} : { description: row.description }),
    ...(row.headerUrl === null ? {} : { headerUrl: row.headerUrl }),
    ...(row.tint === null ? {} : { tint: row.tint }),
    featuredApps: row.featuredApps,
    feedUrl: row.url,
    hasPalApp: row.hasPalApp,
    sensitive: isMatureSource(row),
    isSilent: row.isSilent,
    ...(row.lastFetchedAt === null ? {} : { lastIndexedAt: row.lastFetchedAt.toISOString() }),
    ...(row.changedAt === null ? {} : { lastChangedAt: row.changedAt.toISOString() }),
    ...(lastReachedAt === undefined ? {} : { lastReachedAt })
  }
}

function toAppView(row: AppRow, source: LabellingSource): AppView {
  const labels = listingLabels(row, source)
  return {
    bundleId: row.bundleId,
    name: row.name,
    ...(row.subtitle === null ? {} : { subtitle: row.subtitle }),
    ...(row.developer === null ? {} : { developer: row.developer }),
    ...(row.iconUrl === null ? {} : { iconUrl: row.iconUrl }),
    ...(row.iconBlur === null ? {} : { iconBlur: row.iconBlur }),
    ...(row.category === null ? {} : { category: row.category }),
    ...(row.tint === null ? {} : { tint: row.tint }),
    beta: row.beta,
    labels,
    ...(labels.includes('mature') ? { sensitive: true } : {}),
    screenshots: asScreenshots(row.screenshots)
  }
}

/** One source's copy of an app. The source is asked for because it is what labels the copy. */
export const toListing = (row: AppRow, source: LabellingSource): Listing => ({
  app: toAppView(row, source),
  kinds: asKinds(row.kinds)
})

export function toVersionView(row: VersionRow): VersionView {
  const downloadUrl = archiveUrl(row)
  return {
    version: row.version,
    // The column defaults to an empty string because a null cannot be part of a primary key. That is a storage
    // detail, not a build number, and a page should never have to know the difference.
    ...(row.build === '' ? {} : { build: row.build }),
    ...(row.date === null ? {} : { date: row.date.toISOString() }),
    ...(row.notes === null ? {} : { notes: row.notes }),
    // A feed that does not know writes 0.
    ...(row.size === null || row.size === 0 ? {} : { size: row.size }),
    ...(row.minOs === null ? {} : { minOs: row.minOs }),
    ...(row.kind === 'pal' || row.kind === 'ipa' ? { kind: row.kind } : {}),
    ...(downloadUrl === null ? {} : { downloadUrl })
  }
}

export function toAppDetail(
  app: AppRow,
  source: LabellingSource,
  versions: readonly VersionRow[]
): Omit<AppDetail, 'isEmulator'> {
  const latest = versions[0]
  return {
    listing: toListing(app, source),
    ...(app.description === null ? {} : { description: app.description }),
    ...(app.tint === null ? {} : { tint: app.tint }),
    beta: app.beta,
    ...(latest === undefined ? {} : { latest: toVersionView(latest) }),
    versionCount: versions.length,
    screenshots: asScreenshots(app.screenshots),
    privacy: asPrivacy(app.permissions),
    localized: toLocalizedBag(app.localized)
  }
}

/**
 * One news item, or `null` when the row cannot be shown.
 *
 * The parser will not keep an item without an identifier, a title and a date, so a row missing a title was written
 * by a schema that has moved on. A headline-shaped blank is worse than one fewer item.
 */
export function toNewsItem(row: LabelledNews): NewsItem | null {
  if (row.title === null) {
    return null
  }
  return {
    id: row.identifier,
    title: row.title,
    ...(row.caption === null ? {} : { caption: row.caption }),
    ...(row.date === null ? {} : { date: row.date.toISOString() }),
    ...(row.url === null ? {} : { url: row.url }),
    ...(row.imageUrl === null ? {} : { imageUrl: row.imageUrl }),
    ...(row.appBundleId === null ? {} : { bundleId: row.appBundleId }),
    ...(row.tint === null ? {} : { tint: row.tint }),
    ...(row.isMature ? { sensitive: true } : {})
  }
}
