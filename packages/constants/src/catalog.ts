/**
 * The shapes the storefront components read.
 *
 * These are view types, not database rows and not feed shapes. `packages/ui` knows nothing about Drizzle, about
 * `@altshelf/core`'s canonical shape, or about which mode is rendering — it takes props, and this file is the
 * contract those props satisfy. `apps/web/data/types.ts` maps a row to one of these, so a column added upstream
 * never reaches a component.
 *
 * Field names follow `CONTEXT.md`: a **listing** is one app as a single source offers it, which is exactly what a
 * row on a storefront shows. `Kind` is not restated here — it is `@altshelf/core`'s, because the parser decides
 * what a kind is and a second definition of it would drift silently.
 */
import type { Label } from '@altshelf/constants/labels'
import type { Kind } from '@altshelf/core/kinds'

/** A client a visitor can install with. The store switch filters listings by these. */
export type StoreId = 'pal' | 'classic' | 'sidestore' | 'feather' | 'livecontainer'

/** One piece of a publisher's artwork. `device` decides which tab of the screenshots component it appears under. */
export interface Screenshot {
  url: string
  width?: number
  height?: number
  device?: 'iphone' | 'ipad'
}

export interface AppView {
  /** Never rendered — it addresses the app in a URL. Constraint 11. */
  bundleId: string
  name: string
  subtitle?: string
  developer?: string
  iconUrl?: string
  /** The tiny placeholder painted under the icon while it loads, as a complete data URI. */
  iconBlur?: string
  /** `false` when `image_health` found the URL unreachable, so no request is made at all. §7.5. */
  iconHealthy?: boolean
  category?: string
  screenshots?: readonly Screenshot[]
  /**
   * A pre-release build. AltStore's own feed lists three apps twice with the same name, and only this tells them
   * apart, so a row says `Beta` when it is one. It agrees with `labels`, where a catalogue row records it. Absent means no.
   */
  beta?: boolean
  /**
   * The publisher's colour for this app, as canonical oklch. Painted only through the `--tint` pair, on a hero and
   * on an editorial card (ADR 0040); never on a row.
   */
  tint?: string
  /** What to tell a reader about this copy, in the order to say it: the recommended copy's on the hub (ADR 0047). */
  labels: readonly Label[]
  /**
   * Whether `labels` has `mature`, so its artwork is blurred until the reader lifts it. No other label blurs.
   *
   * On the app rather than on the listing, because the artwork is what is blurred and the artwork belongs to the
   * app. §9 blurs it wherever it appears — a shelf, a search result, a source page — so it travels with the view
   * rather than being decided again at each call site.
   */
  sensitive?: boolean
}

/** One app as one source offers it. */
export interface Listing {
  app: AppView
  kinds: readonly Kind[]
}

/**
 * A reviewer's judgement about who publishes a source. `CONTEXT.md` — Trust.
 *
 * A closed set, because it is set by a human in a pull request and nothing a feed says can raise its own.
 */
export type Trust = 'official' | 'developer' | 'community' | 'unverified'

/** A content label a reviewer put on a source. `CONTEXT.md` — Flag. */
export type Flag = 'nsfw' | 'tweaked' | 'jailbreak'

/** Whether a source's feed was reachable and parseable at the last index. */
export type Health = 'healthy' | 'degraded' | 'unreachable'

/** One publisher, as the hub knows it. */
export interface SourceView {
  /** Everything in it is mature, so its icon is blurred, or its initial stands there where no blur can be lifted. */
  sensitive?: boolean
  slug: string
  name: string
  /** The publisher's own line. */
  subtitle?: string
  iconUrl?: string
  iconHealthy?: boolean
  trust: Trust
  flags: readonly Flag[]
  health: Health
  appCount: number
  website?: string
}

/** What else is in a source, which decides the stores that take it (`canAddSource`). */
export interface SourceContents {
  /** Whether any app in it is a PAL app: it carries a marketplace identifier, or it installs as PAL. */
  hasPalApp: boolean
  /** Whether any app in it is not. */
  hasOtherApp: boolean
}

/**
 * One source that carries a given app, as the canonical app page lists them.
 *
 * `CONTEXT.md`'s canonical listing rule decides which one is canonical; this type records only the answer.
 */
export interface CarrierView extends SourceContents {
  source: SourceView
  /** The version this source offers, already formatted. */
  version?: string
  canonical: boolean
  /** The labels of this source's copy, which are not the other carriers'. */
  labels: readonly Label[]
  /** What this source's copy can be installed by, which need not be what the others' can. */
  kinds: readonly Kind[]
  /** Where a reader goes to install from this source. */
  installHref: string
  /** The carrier's feed, so a Get on the canonical page can build that carrier's install links. */
  feedUrl: string
  /** The archive of this carrier's newest version, for a client that takes the app itself. Never rendered. */
  downloadUrl?: string
  /** Bytes, of that version. */
  size?: number
}

/**
 * One entry in a source's news feed.
 *
 * `dateLabel` is already formatted. The component has no locale and must not guess one —
 * `docs/patterns/localisation.md` — so the page that knows the request locale formats the date and passes words.
 */
export interface NewsItemView {
  id: string
  title: string
  caption?: string
  /** The eyebrow: the date in words, or the word for a pinned item. */
  dateLabel: string
  /** Dated after now by its feed, which is how a publisher holds a notice at the top (CONTEXT.md). */
  pinned: boolean
  url?: string
  imageUrl?: string
  /** The app this item is about, when it is about one. */
  bundleId?: string
  /** The publisher's colour for this item, as canonical oklch; the card's ground through the `--tint` pair. */
  tint?: string
  /** Its picture is blurred until the reader asks for it. */
  sensitive?: true
}
