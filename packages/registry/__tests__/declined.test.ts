import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadDeclined } from '../src/declined.ts'
import { declinedSchema, isDeclined } from '../src/declined-schema.ts'

const fixture = join(import.meta.dirname, 'fixtures/declined.json')

describe('declinedSchema', () => {
  it('requires a reason, because the list exists to stop the crawler re-proposing something', () => {
    const result = declinedSchema.safeParse([{ id: 'example.com', at: '2026-09-02' }])
    expect(result.success).toBe(false)
  })

  it('requires the id to be a normalised source id, not a URL with a scheme', () => {
    const result = declinedSchema.safeParse([{ id: 'https://example.com', reason: 'dead', at: '2026-09-02' }])
    expect(result.success).toBe(false)
  })
})

describe('loadDeclined', () => {
  it('reads the list', async () => {
    const declined = await loadDeclined(fixture)
    expect(declined.map((entry) => entry.id)).toEqual(['dead.example/repo.json', 'spam.example'])
  })

  it('treats a missing file as an empty list, so a fresh checkout is not a failure', async () => {
    expect(await loadDeclined(join(import.meta.dirname, 'fixtures/nothing-here.json'))).toEqual([])
  })
})

describe('isDeclined', () => {
  it('matches on the normalised id, so a trailing slash cannot slip past the list', async () => {
    const declined = await loadDeclined(fixture)
    expect(isDeclined(declined, 'https://dead.example/repo.json/')).toBe(true)
  })

  it('does not match a source that was never refused', async () => {
    const declined = await loadDeclined(fixture)
    expect(isDeclined(declined, 'https://alt.getutm.app')).toBe(false)
  })
})
