/**
 * The closed sets a Postgres enum used to hold (ADR 0044). SQLite has no enum type, so each is a union the column
 * carries as its `$type`; the values are unchanged, so a snapshot reads the same words the database did.
 */
export const TRUSTS = ['official', 'developer', 'community', 'unverified'] as const
export const FLAGS = ['nsfw', 'tweaked', 'jailbreak'] as const
export const SOURCE_STATUSES = ['ok', 'error', 'never'] as const
export const SOURCE_KINDS = ['classic', 'pal', 'both', 'unknown'] as const

export type Trust = (typeof TRUSTS)[number]
export type Flag = (typeof FLAGS)[number]
export type SourceStatus = (typeof SOURCE_STATUSES)[number]
export type SourceKind = (typeof SOURCE_KINDS)[number]

export const TRUST_RANK: Record<string, number> = { official: 0, developer: 1, community: 2, unverified: 3 }
