import type { AppRow } from './schema/apps.ts'
import { TRUST_RANK } from './schema/enums.ts'
import type { SourceRow } from './schema/sources.ts'

/** One source's copy of an app. */
export interface CarrierRows {
  app: AppRow
  source: SourceRow
}

export const rankOf = (source: SourceRow): number => TRUST_RANK[source.trust] ?? 3

/**
 * Spec §6, in order. Returns negative when `left` should be recommended before `right`.
 *
 * A copy whose kind nobody knows has no Get, so it comes after one that has, but never before a more trusted source.
 */
export function betterCarrier(left: CarrierRows, right: CarrierRows): number {
  const byTrust = rankOf(left.source) - rankOf(right.source)
  if (byTrust !== 0) {
    return byTrust
  }

  const byKind = Number(right.app.kinds.length > 0) - Number(left.app.kinds.length > 0)
  if (byKind !== 0) {
    return byKind
  }

  const byDate = (right.app.latestDate?.getTime() ?? 0) - (left.app.latestDate?.getTime() ?? 0)
  if (byDate !== 0) {
    return byDate
  }

  return right.source.appCount - left.source.appCount
}
