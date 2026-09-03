import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { JSON_SCHEMA_FILE, toJsonSchema } from '../src/json-schema.ts'

describe('source.schema.json', () => {
  // The committed file is what an editor reads for autocompletion. If it drifts from the zod schema, a contributor
  // is offered a closed set the lint will then reject, which is a worse experience than no autocompletion at all.
  it('is exactly what the zod schema generates', async () => {
    const committed = JSON.parse(await readFile(JSON_SCHEMA_FILE, 'utf8'))
    expect(committed).toEqual(toJsonSchema())
  })

  it('offers the trust values as a closed set', () => {
    expect(toJsonSchema().properties['trust']?.enum).toEqual(['official', 'developer', 'community', 'unverified'])
  })

  it('offers every origin, including the directories ADR 0029 added', () => {
    expect(toJsonSchema().properties['origins']?.items?.enum).toContain('ipasearch')
  })
})
