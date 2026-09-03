import { describe, expect, it } from 'vitest'
import { ORIGIN_VALUES, registryEntrySchema } from '../src/schema.ts'

/** The spec §5.1 example, which every case below varies one field of. */
const valid = {
  slug: 'utm',
  url: 'https://alt.getutm.app',
  trust: 'developer',
  flags: [],
  origins: ['altstore-classic-trusted', 'awesome-altstore'],
  added: '2026-09-02',
  addedBy: 'seed',
  notes: '',
  blocked: false
}

describe('registryEntrySchema', () => {
  it('accepts the entry shape the spec documents', () => {
    expect(registryEntrySchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    ['uppercase', 'UTM'],
    ['an underscore', 'utm_official'],
    ['a dot', 'alt.getutm.app'],
    ['a leading hyphen', '-utm'],
    ['a trailing hyphen', 'utm-'],
    ['nothing at all', '']
  ])('refuses a slug containing %s, because a slug is a public URL segment', (_label, slug) => {
    expect(registryEntrySchema.safeParse({ ...valid, slug }).success).toBe(false)
  })

  it.each([
    ['plain HTTP', 'http://alt.getutm.app'],
    ['a scheme that is not HTTP at all', 'ftp://alt.getutm.app'],
    ['a relative path', '/alt.getutm.app']
  ])('refuses %s, because the URLs come from strangers', (_label, url) => {
    expect(registryEntrySchema.safeParse({ ...valid, url }).success).toBe(false)
  })

  it('refuses a trust value the reviewer did not choose from', () => {
    expect(registryEntrySchema.safeParse({ ...valid, trust: 'trusted' }).success).toBe(false)
  })

  it('refuses a flag outside the three the notice dialog knows how to explain', () => {
    expect(registryEntrySchema.safeParse({ ...valid, flags: ['piracy'] }).success).toBe(false)
  })

  it('carries every origin the research table records, so provenance survives the seed', () => {
    expect(ORIGIN_VALUES).toContain('ipasearch')
    expect(ORIGIN_VALUES).toContain('altstore-io')
    expect(ORIGIN_VALUES).toContain('sidestore-docs')
  })

  it('refuses an origin outside the enum, so a typo cannot become a second spelling', () => {
    expect(registryEntrySchema.safeParse({ ...valid, origins: ['ipa-search'] }).success).toBe(false)
  })

  it('refuses an added date that is not a calendar date', () => {
    expect(registryEntrySchema.safeParse({ ...valid, added: '2026-09-02T00:00:00Z' }).success).toBe(false)
  })

  it('requires a reason and a date when an entry is blocked', () => {
    const result = registryEntrySchema.safeParse({ ...valid, blocked: true })
    expect(result.success).toBe(false)
  })

  it('accepts a blocked entry that says why and when', () => {
    const result = registryEntrySchema.safeParse({
      ...valid,
      blocked: true,
      blockedReason: 'upstream requested removal',
      blockedAt: '2026-09-02'
    })
    expect(result.success).toBe(true)
  })

  it('refuses a reason or a date on an entry that is not blocked, so the record cannot lie', () => {
    const result = registryEntrySchema.safeParse({ ...valid, blockedReason: 'left over from an earlier edit' })
    expect(result.success).toBe(false)
  })
})
