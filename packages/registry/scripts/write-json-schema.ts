/** Rewrites the committed JSON Schema from the zod schema. Run after changing a value union. */
import { writeFile } from 'node:fs/promises'
import { JSON_SCHEMA_FILE, toJsonSchema } from '../src/json-schema.ts'

await writeFile(JSON_SCHEMA_FILE, `${JSON.stringify(toJsonSchema(), null, 2)}\n`)
