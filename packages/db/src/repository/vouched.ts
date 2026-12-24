import type { SourceRow } from '../schema/sources.ts'

/** The origins that are a store's own list of sources it recommends. */
const STORE_LISTS: readonly string[] = ['altstore-pal-trusted', 'altstore-classic-trusted', 'sidestore-default']

type VouchedSource = Pick<SourceRow, 'origins' | 'trust'>

/**
 * When a source is asked, wherever AltShelf chooses for a reader (CONTEXT.md, Vouched for): a store's own first, then the
 * ones on the list a store recommends, then the rest.
 *
 * It is no trust level, which only a reviewer gives, it is never said on screen, and it leaves nobody out.
 */
export function tierOf(source: VouchedSource): 0 | 1 | 2 {
  if (source.trust === 'official') {
    return 0
  }

  return source.origins.some((origin) => STORE_LISTS.includes(origin)) ? 1 : 2
}

/** The candidates of each tier, in the order the tiers are asked and in their own order inside each. */
export function inTiers<T>(candidates: readonly T[], sourceOf: (candidate: T) => VouchedSource): T[][] {
  return [0, 1, 2].map((tier) => candidates.filter((candidate) => tierOf(sourceOf(candidate)) === tier))
}
