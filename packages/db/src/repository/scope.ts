/**
 * A reader's store, as the kinds it can install (ADR 0043).
 *
 * Every read that answers with listings, sources, news or counts takes one of these last, and a row is in the store
 * when its kinds overlap the store's — overlap rather than containment, because an app offering an `.ipa` and a PAL
 * directory can be installed by either client. `undefined` is every store, which is what a reader who has chosen
 * nothing sees.
 */
import { type AnyColumn, type SQL, sql } from 'drizzle-orm'

export interface StoreScope {
  readonly kinds: readonly string[]
}

/**
 * A comma-separated list with one bound parameter per element.
 *
 * Drizzle's template spreads a JavaScript array into separate parameters rather than sending one value, so a bare
 * `${values}` binds only the first. Building the list keeps every value parameterised, which is the part that
 * matters.
 */
export const listOf = (values: readonly string[]) =>
  sql.join(
    values.map((value) => sql`${value}`),
    sql`, `
  )

/**
 * Whether a JSON array column holds any of these values (ADR 0044).
 *
 * Postgres said `kinds && array[…]`. SQLite reads the array back with `json_each`, which yields a row per element,
 * so overlap is an `exists` over that: the same question, and it uses no index either way at this size.
 */
export const overlaps = (column: AnyColumn, values: readonly string[]): SQL =>
  sql`exists (select 1 from json_each(${column}) where value in (${listOf(values)}))`

/** Whether a JSON array column holds one value. */
export const holds = (column: AnyColumn, value: string): SQL =>
  sql`exists (select 1 from json_each(${column}) where value = ${value})`

/** The condition a kinds column meets inside the scope, or nothing at all when there is no scope. */
export const inScope = (kinds: AnyColumn, scope: StoreScope | undefined): SQL | undefined =>
  scope === undefined || scope.kinds.length === 0 ? undefined : overlaps(kinds, scope.kinds)

/** The same, for a row that has been read. */
export const isInScope = (kinds: readonly string[], scope: StoreScope | undefined): boolean =>
  scope === undefined || scope.kinds.length === 0 || kinds.some((kind) => scope.kinds.includes(kind))
