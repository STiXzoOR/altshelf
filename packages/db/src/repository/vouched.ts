import type { SourceRow } from '../schema/sources.ts'

/** The origins that are a store's own list of sources it recommends. */
const STORE_LISTS: readonly string[] = ['altstore-pal-trusted', 'altstore-classic-trusted', 'sidestore-default']

type VouchedSource = Pick<SourceRow, 'origins' | 'trust'>

/**
 * Whether a store vouches for a source: it is the store's own, or on the list the store recommends (CONTEXT.md).
 *
 * It says who is asked first when AltShelf chooses for a reader. It is no trust level, which only a reviewer gives, it is
 * never said on screen, and it leaves nobody out.
 */
export const isVouchedFor = (source: VouchedSource): boolean =>
  source.trust === 'official' || source.origins.some((origin) => STORE_LISTS.includes(origin))

/** The candidates in the order they are asked: those of the sources that are vouched for, then the rest. */
export function inTiers<T>(candidates: readonly T[], sourceOf: (candidate: T) => VouchedSource): [T[], T[]] {
  return [
    candidates.filter((candidate) => isVouchedFor(sourceOf(candidate))),
    candidates.filter((candidate) => !isVouchedFor(sourceOf(candidate)))
  ]
}
