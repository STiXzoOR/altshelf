import { describe, expect, it } from 'vitest'
import { config } from '../proxy.ts'

/**
 * The matcher, compiled the way it is written.
 *
 * Next anchors each pattern against the whole pathname, so `^…$` is the honest reproduction. The negative
 * lookahead is the whole exclusion, and it is left in: stripping it — as an earlier draft of this test did —
 * leaves `/(.*)`, which matches every path and asserts nothing.
 */
const matches = (pathname: string): boolean =>
  config.matcher.some((pattern) => new RegExp(`^${pattern}$`).test(pathname))

describe('the proxy matcher', () => {
  it('runs on a page', () => {
    expect(matches('/apps')).toBe(true)
    expect(matches('/sources/stix')).toBe(true)
  })

  it.each(['/api/v1/search', '/feeds/stix/source.json', '/design.md', '/brand.css', '/_next/static/chunk.js'])(
    'never runs on %s',
    (pathname) => {
      // Feeds and the public API are data (§18.1). A feed that changed shape by locale would be a different feed.
      expect(matches(pathname)).toBe(false)
    }
  )
})
