/**
 * The shape of a reviewed category override: a bundle id, and the category a reviewer says it belongs to.
 *
 * The value is one of the documented categories rather than any word, because those are the shelves the interface
 * has. An override corrects what the index run decides (redesign spec §7.8); it cannot invent a shelf.
 */
import * as z from 'zod'
import { CATEGORIES } from '@altshelf/core/categories'

export const categoryOverridesSchema = z.record(z.string().min(1), z.enum(CATEGORIES))
