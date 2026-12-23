import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { CATEGORY_OVERRIDES } from '../src/category-overrides.ts'
import { categoryOverridesSchema } from '../src/category-overrides-schema.ts'
import { CATEGORY_OVERRIDES_JSON_SCHEMA_FILE, toCategoryOverridesJsonSchema } from '../src/json-schema.ts'

describe('categoryOverridesSchema', () => {
  it('accepts a bundle id with one of the documented categories', () => {
    expect(categoryOverridesSchema.parse({ 'com.example.app': 'games' })).toEqual({ 'com.example.app': 'games' })
  })

  it('refuses a category the interface has no shelf for', () => {
    expect(categoryOverridesSchema.safeParse({ 'com.example.app': 'emulators' }).success).toBe(false)
  })

  it('refuses an empty bundle id', () => {
    expect(categoryOverridesSchema.safeParse({ '': 'games' }).success).toBe(false)
  })
})

describe('the bundled category overrides', () => {
  it('are the reviewed file, imported rather than read', async () => {
    const file = new URL('../registry/categories.json', import.meta.url)
    expect(CATEGORY_OVERRIDES).toEqual(JSON.parse(await readFile(file, 'utf8')))
  })

  it('have a committed JSON schema that is exactly what the zod schema generates', async () => {
    const committed = JSON.parse(await readFile(CATEGORY_OVERRIDES_JSON_SCHEMA_FILE, 'utf8'))
    expect(committed).toEqual(toCategoryOverridesJsonSchema())
  })
})
