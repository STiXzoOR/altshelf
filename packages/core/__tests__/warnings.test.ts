import { describe, expect, it } from 'vitest'
import { createWarnings, WARNING_CODES } from '../src/warnings'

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

  it('keeps the same code at two different paths', () => {
    const w = createWarnings()
    w.add('size-string', { path: '/apps/0/versions/0' })
    w.add('size-string', { path: '/apps/1/versions/0' })
    expect(w.list()).toHaveLength(2)
  })

  // The largest feed in the corpus has 8857 entries. It must not produce 8857 identical warnings.
  it('collapses a repeated warning raised without a path', () => {
    const w = createWarnings()
    for (let i = 0; i < 1000; i += 1) {
      w.add('size-string')
    }
    expect(w.list()).toHaveLength(1)
  })

  it('omits detail and path rather than carrying undefined', () => {
    const w = createWarnings()
    w.add('json5')
    expect(Object.keys(w.list()[0]!)).toEqual(['code'])
  })

  it('hands back a copy, so a caller cannot mutate the collector', () => {
    const w = createWarnings()
    w.add('json5')
    w.list().push({ code: 'category' })
    expect(w.list()).toHaveLength(1)
  })

  it('declares every code exactly once', () => {
    expect(new Set(WARNING_CODES).size).toBe(WARNING_CODES.length)
  })
})
