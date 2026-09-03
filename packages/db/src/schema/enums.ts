/**
 * The value sets the schema shares.
 *
 * Postgres enums rather than text columns, because these are closed sets and a typo in a write should fail at the
 * database rather than render as an unknown badge. They mirror `@altshelf/registry`'s unions deliberately rather
 * than importing them: a registry value change is a migration here, and being forced to write one is the point.
 */
import { pgEnum } from 'drizzle-orm/pg-core'

export const trustEnum = pgEnum('trust', ['official', 'developer', 'community', 'unverified'])
export const flagEnum = pgEnum('flag', ['nsfw', 'tweaked', 'jailbreak'])

/** `never` is the starting state: a source in the registry that no run has reached yet. */
export const sourceStatusEnum = pgEnum('source_status', ['ok', 'error', 'never'])

/** Spec §4: what a source serves. `both` is a source carrying Classic and PAL entries in one feed. */
export const sourceKindEnum = pgEnum('source_kind', ['classic', 'pal', 'both', 'unknown'])

/** Trust as a number, so the canonical listing rule can order by it. Lower is better. */
export const TRUST_RANK: Record<string, number> = { official: 0, developer: 1, community: 2, unverified: 3 }
