import type { SourceContents, StoreId } from '@altshelf/constants/catalog'
import type { Client } from '@altshelf/core/deep-links'
import type { Kind } from '@altshelf/core/kinds'

/**
 * Which client can install which kind.
 *
 * AltStore PAL installs an ADP directory; AltStore Classic, SideStore, Feather and LiveContainer all take an `.ipa`,
 * which is why one listing commonly offers four of the five. Labels are deliberately absent: they are translatable
 * text and arrive as props, per `docs/patterns/localisation.md`.
 */
const KINDS_PER_STORE: Record<StoreId, readonly Kind[]> = {
  pal: ['pal'],
  classic: ['ipa'],
  sidestore: ['ipa'],
  feather: ['ipa'],
  livecontainer: ['ipa']
}

/** Which client's links a store opens with. */
const CLIENT_PER_STORE: Record<StoreId, Client> = {
  pal: 'altstore-pal',
  classic: 'altstore-classic',
  sidestore: 'sidestore',
  feather: 'feather',
  livecontainer: 'livecontainer'
}

/**
 * What Get hands to a store: the `source` that carries the app, so its updates keep arriving, or the app itself to
 * `install`. `CONTEXT.md` — Store.
 */
export type GetMode = 'source' | 'install'

const GET_MODE_PER_STORE: Record<StoreId, GetMode> = {
  pal: 'source',
  classic: 'source',
  sidestore: 'source',
  feather: 'install',
  livecontainer: 'install'
}

/** Where a reader gets the store itself, each opened to confirm it on 2026-12-24. AltStore PAL and Classic share one. */
const HOME_PER_STORE: Record<StoreId, string> = {
  pal: 'https://altstore.io',
  classic: 'https://altstore.io',
  sidestore: 'https://sidestore.io',
  feather: 'https://github.com/claration/feather',
  livecontainer: 'https://github.com/LiveContainer/LiveContainer'
}

/** Every store, in the order a switch offers them. */
export const STORE_IDS = [
  'pal',
  'classic',
  'sidestore',
  'feather',
  'livecontainer'
] as const satisfies readonly StoreId[]

/** The kinds one store can install, which is what every catalogue read filters by under a reader's store (ADR 0043). */
export function kindsFor(store: StoreId): readonly Kind[] {
  return KINDS_PER_STORE[store]
}

/**
 * The stores that can install a listing with these kinds.
 *
 * Empty when the feed said nothing we could read, which is honest: an empty `data-stores` matches no filter, so the
 * row hides under every store rather than claiming an install that would fail in the client.
 */
export function storesFor(kinds: readonly Kind[]): StoreId[] {
  return STORE_IDS.filter((store) => KINDS_PER_STORE[store].some((kind) => kinds.includes(kind)))
}

export function clientFor(store: StoreId): Client {
  return CLIENT_PER_STORE[store]
}

export function getModeFor(store: StoreId): GetMode {
  return GET_MODE_PER_STORE[store]
}

export function homeOf(store: StoreId): string {
  return HOME_PER_STORE[store]
}

/**
 * Whether a store accepts a source, by what its client checks of every app in it before it adds the source.
 *
 * AltStore PAL refuses the whole source for one app without a marketplace identifier. AltStore Classic, SideStore and
 * Feather refuse it for one app with an identifier. LiveContainer does not look. The versions this was read in are in
 * ADR 0046.
 */
export function canAddSource(store: StoreId, source: SourceContents): boolean {
  if (store === 'livecontainer') {
    return true
  }
  return store === 'pal' ? !source.hasOtherApp : !source.hasPalApp
}
