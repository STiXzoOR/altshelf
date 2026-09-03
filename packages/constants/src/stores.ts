import type { StoreId } from '@altshelf/constants/catalog'
import type { Kind } from '@altshelf/core/kinds'

/**
 * Which client can install which kind.
 *
 * AltStore PAL installs an ADP directory; AltStore Classic and SideStore both sideload a signed `.ipa`, which is
 * why one listing commonly offers two of the three. Labels are deliberately absent: they are translatable text and
 * arrive as props, per `docs/patterns/localisation.md`.
 */
const KINDS_PER_STORE: Record<StoreId, readonly Kind[]> = {
  pal: ['pal'],
  classic: ['ipa'],
  sidestore: ['ipa']
}

/** Every store, in the order a switch offers them. */
export const STORE_IDS: readonly StoreId[] = ['pal', 'classic', 'sidestore']

/**
 * The stores that can install a listing with these kinds.
 *
 * Empty when the feed said nothing we could read, which is honest: an empty `data-stores` matches no filter, so the
 * row hides under every store rather than claiming an install that would fail in the client.
 */
export function storesFor(kinds: readonly Kind[]): StoreId[] {
  return STORE_IDS.filter((store) => KINDS_PER_STORE[store].some((kind) => kinds.includes(kind)))
}
