import { describe, expect, it } from 'vitest'
import { FEED_ERROR_REASONS } from '@altshelf/core/feed-error'
import { reasonOf } from '@/modules/hub/health-reasons'

/** What the indexer writes beside a source it could not read, as the one of six things a reader is told. */
describe('reasonOf', () => {
  it.each([
    ['timeout: no answer within 15000 ms', 'slow'],
    ['dns: getaddrinfo ENOTFOUND apps.example', 'gone'],
    ['not-https: http:// is refused; sources are HTTPS only', 'refused'],
    ['refused-address: refused 10.0.0.1: not a public address', 'refused'],
    ['too-many-redirects: more than 5 redirects', 'refused'],
    ['http-error: 404 Not Found', 'server'],
    ['too-large: more than 16777216 bytes', 'unreadable'],
    ['network: fetch failed', 'unknown'],
    ['unexpected: UNIQUE constraint failed', 'unknown'],
    ['TypeError: cannot read properties of undefined', 'unknown'],
    ['', 'unknown'],
    [null, 'unknown']
  ] as const)('%s is %s', (error, reason) => {
    expect(reasonOf(error)).toBe(reason)
  })

  it.each(FEED_ERROR_REASONS)('a feed that is %s is unreadable', (reason) => {
    expect(reasonOf(`${reason}: https://apps.example is not a feed: ${reason}`)).toBe('unreadable')
  })

  it('reads the word before the colon and not the ones after it', () => {
    expect(reasonOf('network: timeout: dns: http-error: 500')).toBe('unknown')
  })
})
