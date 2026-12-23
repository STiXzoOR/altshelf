import { describe, expect, it } from 'vitest'
import { LABELS, labelsOf } from '../src/labels'

const quiet = { flags: [], feedNsfw: false, beta: false, kinds: ['ipa'], patreon: false } as const

describe('labelsOf', () => {
  it('says nothing about a copy with nothing to say', () => {
    expect(labelsOf(quiet)).toEqual([])
  })

  it('turns flags into labels', () => {
    expect(labelsOf({ ...quiet, flags: ['tweaked', 'jailbreak'] })).toEqual(['tweaked', 'jailbreak'])
  })

  it('is mature once, whoever said so', () => {
    expect(labelsOf({ ...quiet, feedNsfw: true })).toEqual(['mature'])
    expect(labelsOf({ ...quiet, flags: ['nsfw'], feedNsfw: true })).toEqual(['mature'])
  })

  it('says PAL only when PAL is the only kind', () => {
    expect(labelsOf({ ...quiet, kinds: ['pal'] })).toEqual(['pal-only'])
    expect(labelsOf({ ...quiet, kinds: ['pal', 'ipa'] })).toEqual([])
  })

  it('does not call an app PAL only when its feed never says what kind it is', () => {
    expect(labelsOf({ ...quiet, kinds: [] })).toEqual([])
  })

  it('orders labels as LABELS does', () => {
    expect(
      labelsOf({ flags: ['jailbreak', 'nsfw'], feedNsfw: false, beta: true, kinds: ['pal'], patreon: true })
    ).toEqual(['mature', 'jailbreak', 'beta', 'pal-only', 'patreon'])
    expect(LABELS).toEqual(['mature', 'tweaked', 'jailbreak', 'beta', 'pal-only', 'patreon'])
  })
})
