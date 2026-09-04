import { describe, expect, it } from 'vitest'
import { normaliseFeedUrl } from '../src/feed-url.ts'

describe('normaliseFeedUrl', () => {
  it('lowercases the host, drops a default port and an empty query', () => {
    expect(normaliseFeedUrl('https://Example.COM:443/s.json?')).toBe('https://example.com/s.json')
  })

  it('keeps the path’s case, a non-default port and a query that says something', () => {
    // Paths are case-sensitive on most hosts and a query can select the feed; neither is ours to rewrite.
    expect(normaliseFeedUrl('https://example.com:8443/Feed.JSON?v=2')).toBe('https://example.com:8443/Feed.JSON?v=2')
  })

  it('drops the slash a bare host serialises with, so a root feed reads as the registry writes it', () => {
    expect(normaliseFeedUrl('https://alt.getutm.app')).toBe('https://alt.getutm.app')
    expect(normaliseFeedUrl('https://alt.getutm.app/')).toBe('https://alt.getutm.app')
    expect(normaliseFeedUrl('https://example.com/apps/')).toBe('https://example.com/apps/')
  })

  it('drops a fragment, which never reaches a server', () => {
    expect(normaliseFeedUrl('https://example.com/s.json#top')).toBe('https://example.com/s.json')
  })

  it('refuses anything that is not HTTPS', () => {
    expect(normaliseFeedUrl('http://example.com/s.json')).toBeNull()
    expect(normaliseFeedUrl('ftp://example.com/s.json')).toBeNull()
    expect(normaliseFeedUrl('javascript:alert(1)')).toBeNull()
  })

  it('refuses something that is not a URL at all', () => {
    expect(normaliseFeedUrl('not a url')).toBeNull()
    expect(normaliseFeedUrl('')).toBeNull()
  })

  it('refuses credentials in the URL, which a feed address never carries', () => {
    expect(normaliseFeedUrl('https://user:secret@example.com/s.json')).toBeNull()
  })

  it('trims the whitespace a copied address arrives with', () => {
    expect(normaliseFeedUrl('  https://example.com/s.json \n')).toBe('https://example.com/s.json')
  })
})
