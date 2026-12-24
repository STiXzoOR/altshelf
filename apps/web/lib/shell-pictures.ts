import type { StoreId } from '@altshelf/constants/catalog'

/**
 * Each store app's own icon. AltStore PAL and AltStore Classic have one. A new picture takes a new name: browsers keep
 * these for a year.
 */
export const STORE_PICTURES: Readonly<Record<StoreId, string>> = {
  pal: '/icons/stores/altstore.webp',
  classic: '/icons/stores/altstore.webp',
  sidestore: '/icons/stores/sidestore.webp',
  feather: '/icons/stores/feather.webp',
  livecontainer: '/icons/stores/livecontainer.webp'
}

/**
 * The pictures of ours that the site draws around a page: the chosen store's in the pill and beside Get, and the site's
 * own over the install steps. The service worker keeps them from its installation, because a reader can choose a store
 * and lose the network before its icon was ever drawn. 14 KB in all.
 */
export const KEPT_PICTURES: readonly string[] = [...new Set(Object.values(STORE_PICTURES)), '/icons/icon-192.png']
