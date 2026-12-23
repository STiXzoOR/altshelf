/**
 * The reviewed category overrides as a value, validated on import so a malformed one fails before a run writes
 * anything. Imported rather than read for the reason `declined-list.ts` gives.
 */
import type { Category } from '@altshelf/core/categories'
import raw from '../registry/categories.json' with { type: 'json' }
import { categoryOverridesSchema } from './category-overrides-schema.ts'

export const CATEGORY_OVERRIDES: Readonly<Record<string, Category>> = categoryOverridesSchema.parse(raw)
