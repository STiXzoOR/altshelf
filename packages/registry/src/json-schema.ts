/**
 * The JSON Schema an editor reads when someone opens a registry file.
 *
 * Generated from the zod schema rather than written beside it, because two hand-maintained copies of eighteen origin
 * values would drift on the first addition and the drift would show up as an editor offering a value the lint then
 * rejects. `pnpm --filter @altshelf/registry registry:schema` rewrites the committed file; a test fails if it is
 * stale.
 *
 * The blocked-requires-a-reason rule is not here. It is a relationship between fields, the lint enforces it, and the
 * point of this file is autocompletion of the closed sets.
 */
import { join } from 'node:path'
import * as z from 'zod'
import { categoryOverridesSchema } from './category-overrides-schema.ts'
import { emulatorOverridesSchema } from './emulator-overrides-schema.ts'
import { registryEntryObject } from './schema.ts'

export const JSON_SCHEMA_FILE = join(import.meta.dirname, '../schema/source.schema.json')

export const CATEGORY_OVERRIDES_JSON_SCHEMA_FILE = join(import.meta.dirname, '../schema/categories.schema.json')

export const EMULATOR_OVERRIDES_JSON_SCHEMA_FILE = join(import.meta.dirname, '../schema/emulators.schema.json')

export interface SourceJsonSchema {
  $schema: string
  title: string
  properties: Record<string, { enum?: string[]; items?: { enum?: string[] } }>
  [key: string]: unknown
}

export function toJsonSchema(): SourceJsonSchema {
  return {
    ...z.toJSONSchema(registryEntryObject, { io: 'input' }),
    title: 'AltShelf registry source'
  } as SourceJsonSchema
}

/** The same for `registry/categories.json`, where the closed set is the category. */
export function toCategoryOverridesJsonSchema(): Record<string, unknown> {
  return {
    ...z.toJSONSchema(categoryOverridesSchema, { io: 'input' }),
    title: 'AltShelf category overrides'
  }
}

/** And for `registry/emulators.json`, where the answer is yes or no. */
export function toEmulatorOverridesJsonSchema(): Record<string, unknown> {
  return {
    ...z.toJSONSchema(emulatorOverridesSchema, { io: 'input' }),
    title: 'AltShelf emulator overrides'
  }
}
