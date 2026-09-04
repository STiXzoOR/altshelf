import { describe, expect, it } from 'vitest'
import { mergeCandidates, normaliseCandidate } from '../../src/discover/candidate.ts'

describe('normaliseCandidate', () => {
  it('lowercases the host, drops a default port and an empty query', () => {
    expect(normaliseCandidate('https://Example.COM:443/s.json?', 'github-topic')?.url).toBe(
      'https://example.com/s.json'
    )
  })

  it('refuses anything that is not HTTPS', () => {
    expect(normaliseCandidate('http://example.com/s.json', 'github-topic')).toBeNull()
    expect(normaliseCandidate('ftp://example.com/s.json', 'github-topic')).toBeNull()
  })

  it('turns a PAL entry with no sourceURL into its identifier URL', () => {
    // §11.1's table: entries without `sourceURL` become `https://<identifier>`.
    expect(normaliseCandidate('com.example.marketplace', 'altstore-pal-trusted')?.url).toBe(
      'https://com.example.marketplace'
    )
  })

  it('does not invent a URL from a bare identifier for any other input', () => {
    // A Classic identifier is reverse-DNS, not a host; `https://io.altstore.example` would be a weekly dead fetch.
    expect(normaliseCandidate('io.altstore.example', 'altstore-classic-trusted')).toBeNull()
  })

  it('tags the candidate with the origin that produced it, and keeps a name as a hint', () => {
    expect(normaliseCandidate('https://a.example/s.json', 'awesome-altstore', 'A Source')).toEqual({
      url: 'https://a.example/s.json',
      origins: ['awesome-altstore'],
      name: 'A Source'
    })
  })
})

describe('mergeCandidates', () => {
  it('unions the origins of the same URL found by several inputs', () => {
    const merged = mergeCandidates([
      { url: 'https://a/s.json', origins: ['github-topic'] },
      { url: 'https://a/s.json', origins: ['awesome-altstore'] }
    ])
    expect(merged).toEqual([{ url: 'https://a/s.json', origins: ['awesome-altstore', 'github-topic'] }])
  })

  it('keeps the first name it saw, and sorts by URL so a run is reproducible', () => {
    const merged = mergeCandidates([
      { url: 'https://b/s.json', origins: ['github-topic'] },
      { url: 'https://a/s.json', origins: ['github-topic'], name: 'First' },
      { url: 'https://a/s.json', origins: ['sidestore-default'], name: 'Second' }
    ])
    expect(merged.map((candidate) => candidate.url)).toEqual(['https://a/s.json', 'https://b/s.json'])
    expect(merged[0]?.name).toBe('First')
    expect(merged[1]?.name).toBeUndefined()
  })
})
