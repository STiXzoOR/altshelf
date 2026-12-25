import type {
  AppView,
  CarrierView,
  Listing,
  SourceContents,
  SourceView,
  StoreId,
  Trust
} from '@altshelf/constants/catalog'
import { canAddSource, clientFor, getModeFor, kindsFor, STORE_IDS } from '@altshelf/constants/stores'
import { acceptsUrl, addSourceLink, installLink } from '@altshelf/core/deep-links'
import type { Kind } from '@altshelf/core/kinds'

/**
 * Which link Get follows into a store, and which source's copy of an app it hands over (ADR 0046).
 *
 * The shapes of the links are `@altshelf/core/deep-links`', and what a store installs is `@altshelf/constants/stores`'.
 * This decides which of them a store is given, for the page that says whether there is a Get and for the flow that
 * follows it, so the two cannot disagree.
 */

/** What a press on a row knows: enough to name the panel and to ask for the rest. */
export type GetTarget =
  | {
      kind: 'app'
      bundleId: string
      name: string
      /** What any copy installs with, so a row says at once whether the reader's store is among them. */
      kinds: readonly Kind[]
      /** The source whose page the row is on, whose copy is then the one. */
      source?: string
    }
  | { kind: 'source'; slug: string; name: string }

/** What names an app. */
export type AppTarget = Extract<GetTarget, { kind: 'app' }>

/** A row's target. Small, because every row of a page sends its own to the browser. */
export function appTarget(listing: Listing, source?: string): AppTarget {
  return {
    kind: 'app',
    bundleId: listing.app.bundleId,
    name: listing.app.name,
    kinds: listing.kinds,
    ...(source === undefined ? {} : { source })
  }
}

/** One source's copy of an app, and what else is in that source. */
export interface GetCopy extends SourceContents {
  slug: string
  sourceName: string
  /** The recommended copy, whose words and artwork the app's page shows. */
  canonical: boolean
  feedUrl: string
  /** The archive of its newest version. A PAL app has none. */
  downloadUrl?: string
  kinds: readonly Kind[]
  version?: string
  /** Bytes, of that version. */
  size?: number
}

/** What a panel shows at its head, whatever it is about. */
interface ResolvedHead {
  name: string
  /** The page to scan or to copy the address of, without the store or the language. */
  pagePath: string
  iconUrl?: string
  /** An app's icon is blurred, as it is everywhere else. A source's is left out: it has no blur to lift. */
  sensitive?: boolean
}

/** An app to get, with every copy there is of it. */
export interface ResolvedApp extends ResolvedHead {
  kind: 'app'
  copies: readonly GetCopy[]
}

/** A source to add. */
export interface ResolvedSource extends ResolvedHead, SourceContents {
  kind: 'source'
  feedUrl: string
  appCount: number
  trust: Trust
}

/** What is known about a target once its page or the API has said. The `kind` alone tells Get from Add. */
export type ResolvedTarget = ResolvedApp | ResolvedSource

/** An app as a page that has read its carriers knows it: the hub's with all of them, a carrier's row with its own. */
export function resolvedApp(app: AppView, pagePath: string, carriers: readonly CarrierView[]): ResolvedApp {
  return {
    kind: 'app',
    name: app.name,
    pagePath,
    ...(app.iconUrl === undefined || app.iconHealthy === false ? {} : { iconUrl: app.iconUrl }),
    ...(app.sensitive === undefined ? {} : { sensitive: app.sensitive }),
    copies: carriers.map((carrier) => ({
      slug: carrier.source.slug,
      sourceName: carrier.source.name,
      canonical: carrier.canonical,
      feedUrl: carrier.feedUrl,
      hasPalApp: carrier.hasPalApp,
      hasOtherApp: carrier.hasOtherApp,
      kinds: carrier.kinds,
      ...(carrier.version === undefined ? {} : { version: carrier.version }),
      ...(carrier.downloadUrl === undefined ? {} : { downloadUrl: carrier.downloadUrl }),
      ...(carrier.size === undefined ? {} : { size: carrier.size })
    }))
  }
}

/** What a source's own page knows of it. */
interface SourceFacts
  extends Pick<SourceView, 'slug' | 'name' | 'iconUrl' | 'iconHealthy' | 'trust' | 'appCount'>, SourceContents {
  feedUrl: string
  sensitive?: boolean | undefined
}

export function resolvedSource(source: SourceFacts): ResolvedSource {
  return {
    kind: 'source',
    name: source.name,
    pagePath: `/sources/${source.slug}`,
    ...(source.iconUrl === undefined || source.iconHealthy === false ? {} : { iconUrl: source.iconUrl }),
    ...(source.sensitive === undefined ? {} : { sensitive: source.sensitive }),
    feedUrl: source.feedUrl,
    hasPalApp: source.hasPalApp,
    hasOtherApp: source.hasOtherApp,
    appCount: source.appCount,
    trust: source.trust
  }
}

/** An address's protocol, or `null` when it is no address: a feed can publish anything. */
function protocolOf(url: string): string | null {
  try {
    return new URL(url).protocol
  } catch {
    return null
  }
}

/** Whether a store can be handed this address: one of the web's, that its client takes. */
function canInstallFrom(store: StoreId, url: string): boolean {
  const protocol = protocolOf(url)
  return (protocol === 'https:' || protocol === 'http:') && acceptsUrl(clientFor(store), url)
}

interface AddedSource extends SourceContents {
  feedUrl: string
}

/** The link that adds a source, or `null` for a store that would refuse it. */
const sourceLink = (store: StoreId, source: AddedSource): string | null =>
  canAddSource(store, source) && canInstallFrom(store, source.feedUrl)
    ? addSourceLink(clientFor(store), source.feedUrl)
    : null

/** What of a copy decides which stores take it. */
type CopyFacts = Pick<GetCopy, 'downloadUrl' | 'feedUrl' | 'hasOtherApp' | 'hasPalApp' | 'kinds'>

function linkForCopy(store: StoreId, copy: CopyFacts): string | null {
  if (!kindsFor(store).some((kind) => copy.kinds.includes(kind))) {
    return null
  }
  if (getModeFor(store) === 'source') {
    return sourceLink(store, copy)
  }
  return copy.downloadUrl !== undefined && canInstallFrom(store, copy.downloadUrl)
    ? installLink(clientFor(store), copy.downloadUrl)
    : null
}

/** Whether a store can be handed this copy. */
export const canTakeCopy = (store: StoreId, copy: CopyFacts): boolean => linkForCopy(store, copy) !== null

/** The copy a store is handed: the recommended one where the store takes it, else the first it does. */
export function copyFor(store: StoreId, target: ResolvedApp): GetCopy | null {
  const taken = target.copies.filter((copy) => linkForCopy(store, copy) !== null)

  return taken.find((copy) => copy.canonical) ?? taken[0] ?? null
}

/** The link into a store, or `null` when the store cannot take what there is to hand over. */
export function linkFor(store: StoreId, target: ResolvedTarget): string | null {
  if (target.kind === 'source') {
    return sourceLink(store, target)
  }
  const copy = copyFor(store, target)

  return copy === null ? null : linkForCopy(store, copy)
}

/** Every store with a link, in the order a switch offers them. */
export function storesOf(target: ResolvedTarget): readonly StoreId[] {
  return STORE_IDS.filter((store) => linkFor(store, target) !== null)
}

/** Whether it is known what installs an app, and still no store takes it: each refuses the source, or the address. */
export const hasRefusedCopy = (target: ResolvedTarget): boolean =>
  target.kind === 'app' && target.copies.some((copy) => copy.kinds.length > 0) && storesOf(target).length === 0

/** Whether a reader's store has a link, which for every store means that some store has. */
export const isForStore = (target: ResolvedTarget, store: StoreId | 'all'): boolean =>
  store === 'all' ? storesOf(target).length > 0 : linkFor(store, target) !== null

/** The recommended copy, or the first there is. */
export function recommendedOf(target: ResolvedTarget): GetCopy | null {
  return target.kind === 'source' ? null : (target.copies.find((copy) => copy.canonical) ?? target.copies[0] ?? null)
}

/**
 * Whether a reader loses nothing by a Get that insists on one source's copy, beside one that may take any: each store
 * that takes some copy takes this one too, or the reader's own store does, where one is chosen. Nothing is lost either
 * where no copy is for the store.
 */
export function isCopyEnough(target: ResolvedApp, source: string, store: StoreId | 'all'): boolean {
  const own = { ...target, copies: target.copies.filter((copy) => copy.slug === source) }

  return (store === 'all' ? STORE_IDS : [store]).every((id) => isForStore(own, id) || !isForStore(target, id))
}

/** The recommended copy, when it has an archive that a computer can download and install. A marketplace app has none. */
export function fileOf(target: ResolvedTarget): GetCopy | null {
  const copy = recommendedOf(target)

  return copy?.downloadUrl !== undefined && copy.kinds.includes('ipa') && protocolOf(copy.downloadUrl) === 'https:'
    ? copy
    : null
}
