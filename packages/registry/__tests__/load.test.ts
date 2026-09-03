import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadRegistry } from '../src/load.ts'

const fixture = (name: string) => join(import.meta.dirname, 'fixtures', name)

describe('loadRegistry', () => {
  it('reads every entry in the folder', async () => {
    const entries = await loadRegistry(fixture('good'))
    expect(entries).toHaveLength(3)
  })

  it('sorts by slug, so a caller never depends on what the filesystem happened to return', async () => {
    const entries = await loadRegistry(fixture('good'))
    expect(entries.map((entry) => entry.slug)).toEqual(['alpha', 'beta', 'gamma'])
  })

  it('names the file when one is invalid, because that message is what a contributor sees', async () => {
    await expect(loadRegistry(fixture('invalid'))).rejects.toThrow(/broken\.json/)
  })

  it('says which rule the invalid file broke, not just that it failed', async () => {
    await expect(loadRegistry(fixture('invalid'))).rejects.toThrow(/slug/)
  })

  // The filename is the slug is the URL. A file whose name disagrees with its slug means one of the two is a typo,
  // and picking a winner silently would either move a public page or leave a file nobody can find by its path.
  it('refuses a file whose name does not match the slug inside it', async () => {
    await expect(loadRegistry(fixture('mismatched'))).rejects.toThrow(/wrong-name\.json/)
  })

  it('returns an empty list for an empty folder rather than throwing', async () => {
    const entries = await loadRegistry(fixture('empty'))
    expect(entries).toEqual([])
  })
})
