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

  it('runs on a page whose last segment is a bundle id', () => {
    // A bundle id is reverse-DNS and full of dots, and a matcher that excludes "anything with a dot" — which is
    // the one every next-intl example ships — skips the locale rewrite on it. The page then never matches
    // `/[locale]/sources/[slug]/apps/[bundleId]` and every app page in the catalogue is a 404.
    expect(matches('/sources/stix/apps/com.rileytestut.Delta')).toBe(true)
    expect(matches('/sources/stix/apps/com.rileytestut.Delta/versions')).toBe(true)
    expect(matches('/apps/org.dolphin-emu.dolphinios')).toBe(true)
  })

  it.each([
    '/api/v1/search',
    '/feeds/stix/source.json',
    '/design.md',
    '/brand.css',
    '/favicon.ico',
    '/opengraph-image.png',
    '/_next/static/chunk.js'
  ])('never runs on %s', (pathname) => {
    // Feeds and the public API are data (§18.1). A feed that changed shape by locale would be a different feed.
    expect(matches(pathname)).toBe(false)
  })
})
