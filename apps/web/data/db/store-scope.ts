/**
 * A reader's store as the scope every repository read takes (ADR 0043): nothing for every store, and the kinds the
 * store can install otherwise. One place, so the hub's reads and a source's reads cannot disagree about it.
 */
import { kindsFor, STORE_IDS } from '@altshelf/constants/stores'
import type { StoreScope } from '@altshelf/db/repository/scope'
import type { StoreFilter } from '@/modules/shell/preferences'

export const scopeOf = (store: StoreFilter): StoreScope | undefined =>
  store === 'all' ? undefined : { kinds: kindsFor(store) }

/** What any store installs. A card invites a reader to get its app, so one that no store installs is not on one. */
export const INSTALLABLE = { kinds: [...new Set(STORE_IDS.flatMap((store) => kindsFor(store)))] }
