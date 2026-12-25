import type { IconSvgElement } from '@hugeicons/react'
import { STORE_FILTERS, type StoreFilter } from '@/modules/shell/preferences'
import { STORE_ICONS } from '@/modules/shell/store-icons'

/** One row of any list that offers the stores. */
export interface StoreOption {
  value: StoreFilter
  /** Its name, standing by itself: "Every store". */
  label: string
  /** Its name inside a phrase, where that is another: "every store", after "for". */
  inPhrase?: string
  icon: IconSvgElement
}

/** Each store's name in the `settings` namespace. */
export const STORE_WORD_KEYS = {
  all: 'storeAll',
  pal: 'storePal',
  classic: 'storeClassic',
  sidestore: 'storeSidestore',
  feather: 'storeFeather',
  livecontainer: 'storeLivecontainer'
} as const satisfies Readonly<Record<StoreFilter, string>>

/** The one line on what Get does with each store, in the `settings` namespace. */
export const STORE_LINE_KEYS = {
  all: 'storeAllLine',
  pal: 'storePalLine',
  classic: 'storeClassicLine',
  sidestore: 'storeSidestoreLine',
  feather: 'storeFeatherLine',
  livecontainer: 'storeLivecontainerLine'
} as const satisfies Readonly<Record<StoreFilter, string>>

/**
 * The rows every store list draws, in the switch's order.
 *
 * The words are the caller's. The first store is a phrase and not a name, so it reads another way inside one: "for every
 * store", and in German in another case.
 */
export function storeOptions(
  words: Readonly<Record<StoreFilter, string>>,
  everyStoreInPhrase?: string
): readonly StoreOption[] {
  return STORE_FILTERS.map((store) => ({
    value: store,
    label: words[store],
    icon: STORE_ICONS[store],
    ...(store === 'all' && everyStoreInPhrase !== undefined ? { inPhrase: everyStoreInPhrase } : {})
  }))
}
