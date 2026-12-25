import { type SQL, sql } from 'drizzle-orm'
import { appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'

/**
 * The category a reader is shown for a listing: the one the index run decided for the app (redesign spec §7.8).
 *
 * `apps.category` is only what one feed declared, and most declare nothing, so a read that shows it puts an app under
 * Photo & Video on one page and under Other on its own. Every query that uses this left-joins `catalog` on the bundle
 * id. A listing no run has reached has no catalogue row yet, and its feed's word is all there is.
 */
export const decidedCategory: SQL<string | null> = sql`coalesce(${catalogTable.category}, ${appsTable.category})`
