import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { EMULATOR_OVERRIDES } from '../src/emulator-overrides.ts'
import { emulatorOverridesSchema } from '../src/emulator-overrides-schema.ts'
import { EMULATOR_OVERRIDES_JSON_SCHEMA_FILE, toEmulatorOverridesJsonSchema } from '../src/json-schema.ts'

describe('emulatorOverridesSchema', () => {
  it('says yes or no about a bundle id, and nothing else', () => {
    expect(emulatorOverridesSchema.parse({ 'com.a': true, 'com.b': false })).toEqual({ 'com.a': true, 'com.b': false })
    expect(emulatorOverridesSchema.safeParse({ 'com.a': 'yes' }).success).toBe(false)
    expect(emulatorOverridesSchema.safeParse({ '': true }).success).toBe(false)
  })
})

describe('the bundled emulator overrides', () => {
  it('are the reviewed file, imported rather than read', async () => {
    const file = new URL('../registry/emulators.json', import.meta.url)
    expect(EMULATOR_OVERRIDES).toEqual(JSON.parse(await readFile(file, 'utf8')))
  })

  it('have a committed JSON schema that is exactly what the zod schema generates', async () => {
    const committed = JSON.parse(await readFile(EMULATOR_OVERRIDES_JSON_SCHEMA_FILE, 'utf8'))
    expect(committed).toEqual(toEmulatorOverridesJsonSchema())
  })
})
