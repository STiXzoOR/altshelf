/**
 * A reader's store as the scope every repository read takes (ADR 0043): nothing for every store, and the kinds the
 * store can install otherwise. One place, so the hub's reads and a source's reads cannot disagree about it.
 */
import { kindsFor } from '@altshelf/constants/stores'
import type { StoreScope } from '@altshelf/db/repository/scope'
import type { StoreFilter } from '@/modules/shell/preferences'

export const scopeOf = (store: StoreFilter): StoreScope | undefined =>
  store === 'all' ? undefined : { kinds: kindsFor(store) }
