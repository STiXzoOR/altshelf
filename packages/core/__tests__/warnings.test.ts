import { describe, expect, it } from 'vitest'
import { createWarnings, WARNING_CODES } from '../src/warnings.ts'

describe('the warning collector', () => {
  it('keeps insertion order', () => {
    const w = createWarnings()
    w.add('json5')
    w.add('legacy-version')
    expect(w.list().map((x) => x.code)).toEqual(['json5', 'legacy-version'])
  })

  it('records one warning per distinct unknown key, not one per occurrence', () => {
    const w = createWarnings()
    w.add('unknown-key', { detail: 'beta' })
    w.add('unknown-key', { detail: 'beta' })
    w.add('unknown-key', { detail: 'gamma' })
    expect(
      w
        .list()
        .filter((x) => x.code === 'unknown-key')
        .map((x) => x.detail)
    ).toEqual(['beta', 'gamma'])
  })

  // Running over the corpus produced 23,108 date-format warnings, nearly all from one 8,857-entry feed. One row
  // per occurrence would push tens of thousands of near-identical rows into the database to say one thing.
  it('counts repeats instead of listing them, keeping the first path', () => {
    const w = createWarnings()
    w.add('size-string', { path: '/apps/0/versions/0' })
    w.add('size-string', { path: '/apps/1/versions/0' })
    expect(w.list()).toEqual([{ code: 'size-string', path: '/apps/0/versions/0', count: 2 }])
  })

  it('collapses a thousand repeats into one entry', () => {
    const w = createWarnings()
    for (let i = 0; i < 1000; i += 1) {
      w.add('size-string')
    }
    expect(w.list()).toEqual([{ code: 'size-string', count: 1000 }])
  })

  it('omits detail and path rather than carrying undefined', () => {
    const w = createWarnings()
    w.add('json5')
    expect(Object.keys(w.list()[0]!).toSorted()).toEqual(['code', 'count'])
  })

  it('hands back a copy, so a caller cannot mutate the collector', () => {
    const w = createWarnings()
    w.add('json5')
    w.list().push({ code: 'category', count: 1 })
    w.list()[0]!.count = 99
    expect(w.list()).toEqual([{ code: 'json5', count: 1 }])
  })

  it('declares every code exactly once', () => {
    expect(new Set(WARNING_CODES).size).toBe(WARNING_CODES.length)
  })
})
