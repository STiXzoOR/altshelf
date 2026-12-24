import type { SourceRow } from '../schema/sources.ts'
import { inTiers } from './vouched.ts'

type NamedSource = Pick<SourceRow, 'name' | 'slug'>

/** A source's name as a reader compares two. One no run has read has only its slug, which no other source has. */
export const readAs = (source: NamedSource): string => source.name?.trim().toLowerCase() || source.slug

/** Whether a reader takes two sources for one: mirrors of a feed keep its name. */
export const isSameToReader = (one: NamedSource, other: NamedSource): boolean => readAs(one) === readAs(other)

/** The first candidate of each key, in order. */
export function firstOfEach<T>(candidates: readonly T[], keyOf: (candidate: T) => string): T[] {
  const seen = new Set<string>()
  return candidates.filter((candidate) => {
    const key = keyOf(candidate)
    const isFirst = !seen.has(key)
    seen.add(key)
    return isFirst
  })
}

/**
 * The candidates with one source of each name, in their own order: the one that is asked first where AltShelf chooses,
 * and of two asked together the one with more apps. The same card would otherwise come round once for every mirror.
 */
export function onePerName<T>(candidates: readonly T[], sourceOf: (candidate: T) => SourceRow): T[] {
  const byRank = inTiers(candidates, sourceOf).flatMap((tier) =>
    tier.toSorted((left, right) => sourceOf(right).appCount - sourceOf(left).appCount)
  )
  const kept = new Set(firstOfEach(byRank, (candidate) => readAs(sourceOf(candidate))))

  return candidates.filter((candidate) => kept.has(candidate))
}
