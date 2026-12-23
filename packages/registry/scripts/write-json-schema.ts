/** Rewrites the committed JSON Schemas from the zod schemas. Run after changing a value union. */
import { writeFile } from 'node:fs/promises'
import {
  CATEGORY_OVERRIDES_JSON_SCHEMA_FILE,
  EMULATOR_OVERRIDES_JSON_SCHEMA_FILE,
  JSON_SCHEMA_FILE,
  toCategoryOverridesJsonSchema,
  toEmulatorOverridesJsonSchema,
  toJsonSchema
} from '../src/json-schema.ts'

await writeFile(JSON_SCHEMA_FILE, `${JSON.stringify(toJsonSchema(), null, 2)}\n`)
await writeFile(CATEGORY_OVERRIDES_JSON_SCHEMA_FILE, `${JSON.stringify(toCategoryOverridesJsonSchema(), null, 2)}\n`)
await writeFile(EMULATOR_OVERRIDES_JSON_SCHEMA_FILE, `${JSON.stringify(toEmulatorOverridesJsonSchema(), null, 2)}\n`)
