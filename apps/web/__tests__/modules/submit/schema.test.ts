import { describe, expect, it } from 'vitest'
import { submitSchema } from '@/modules/submit/schema'

const valid = {
  url: 'https://example.com/source.json',
  handle: 'octocat',
  relationship: 'developer',
  notes: 'I publish these apps myself.'
}

describe('the submission schema', () => {
  it('requires an HTTPS URL', () => {
    expect(submitSchema.safeParse({ ...valid, url: 'http://example.com/s.json' }).success).toBe(false)
    expect(submitSchema.safeParse({ ...valid, url: 'https://example.com/s.json' }).success).toBe(true)
  })

  it('refuses a URL that is not a URL', () => {
    expect(submitSchema.safeParse({ ...valid, url: 'javascript:alert(1)' }).success).toBe(false)
    expect(submitSchema.safeParse({ ...valid, url: 'not a url' }).success).toBe(false)
  })

  it('says why a URL was refused in words a visitor can act on', () => {
    const result = submitSchema.safeParse({ ...valid, url: 'http://example.com/s.json' })
    expect(result.success).toBe(false)
    if (result.success) {
      return
    }
    expect(result.error.issues.map((issue) => issue.message)).toEqual([
      expect.stringMatching(/must be an HTTPS address/)
    ])
  })

  it('accepts a bare GitHub handle and rejects a URL in that field', () => {
    expect(submitSchema.safeParse({ ...valid, handle: 'octocat' }).success).toBe(true)
    expect(submitSchema.safeParse({ ...valid, handle: 'https://github.com/octocat' }).success).toBe(false)
    expect(submitSchema.safeParse({ ...valid, handle: '@octocat' }).success).toBe(false)
  })

  it('treats an empty handle and empty notes as absent, which is what an untouched form field sends', () => {
    const result = submitSchema.safeParse({ ...valid, handle: '', notes: '' })
    expect(result.success).toBe(true)
    if (!result.success) {
      return
    }
    expect(result.data.handle).toBeUndefined()
    expect(result.data.notes).toBeUndefined()
  })

  it('closes the relationship set to the three §10 names', () => {
    for (const relationship of ['developer', 'community', 'found']) {
      expect(submitSchema.safeParse({ ...valid, relationship }).success).toBe(true)
    }
    expect(submitSchema.safeParse({ ...valid, relationship: 'owner' }).success).toBe(false)
  })

  it('caps notes at five hundred characters', () => {
    expect(submitSchema.safeParse({ ...valid, notes: 'x'.repeat(500) }).success).toBe(true)
    expect(submitSchema.safeParse({ ...valid, notes: 'x'.repeat(501) }).success).toBe(false)
  })

  it('refuses a field it does not know, so nothing rides through the action unnamed', () => {
    expect(submitSchema.safeParse({ ...valid, trust: 'official' }).success).toBe(false)
  })
})
