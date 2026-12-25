import type { StoreId } from '@altshelf/constants/catalog'

/** Each store's full name, as the key of the `app` namespace's word for it: "AltStore Classic", where a switch says "Classic". */
export const STORE_NAME_KEYS = {
  pal: 'clientPal',
  classic: 'clientClassic',
  sidestore: 'clientSidestore',
  feather: 'clientFeather',
  livecontainer: 'clientLivecontainer'
} as const satisfies Readonly<Record<StoreId, string>>
