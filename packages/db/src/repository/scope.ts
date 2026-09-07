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
 * A Postgres array literal with one bound parameter per element.
 *
 * Drizzle's template spreads a JavaScript array into separate parameters rather than sending one array, so
 * `${values}::text[]` binds the first element and Postgres rejects it. Building `array[$1, $2]` keeps every value
 * parameterised, which is the part that matters.
 */
export const arrayOf = (values: readonly string[]) =>
  sql`array[${sql.join(
    values.map((value) => sql`${value}`),
    sql`, `
  )}]`

/** The condition a kinds column meets inside the scope, or nothing at all when there is no scope. */
export const inScope = (kinds: AnyColumn, scope: StoreScope | undefined): SQL | undefined =>
  scope === undefined ? undefined : sql`${kinds} && ${arrayOf(scope.kinds)}::text[]`
