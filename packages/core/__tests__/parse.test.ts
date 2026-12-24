import { describe, expect, it } from 'vitest'
import { FeedError } from '../src/feed-error.ts'
import { parseFeed } from '../src/parse.ts'

const URL = 'https://example.com/feed.json'
const bytes = (text: string) => new TextEncoder().encode(text)
const minimal = JSON.stringify({ name: 'Example', apps: [] })
const codes = (body: string) => parseFeed(bytes(body), { url: URL }).warnings.map((warning) => warning.code)

const reasonOf = (body: string): string => {
  try {
    parseFeed(bytes(body), { url: URL })
  } catch (error) {
    return error instanceof FeedError ? error.reason : 'not-a-feed-error'
  }
  return 'did-not-throw'
}

describe('reading the body', () => {
  it('accepts a UTF-8 byte-order mark', () => {
    expect(parseFeed(bytes(`﻿${minimal}`), { url: URL }).source.name).toBe('Example')
  })

  it('accepts leading whitespace', () => {
    expect(parseFeed(bytes(`\n\n  ${minimal}`), { url: URL }).source.name).toBe('Example')
  })

  it('parses JSON5 and says it had to', () => {
    const result = parseFeed(bytes('{ name: "Example", apps: [], /* trailing */ }'), { url: URL })
    expect(result.source.name).toBe('Example')
    expect(result.warnings.map((warning) => warning.code)).toContain('json5')
  })

  it('does not warn about json5 for ordinary JSON', () => {
    expect(codes(minimal)).not.toContain('json5')
  })

  it('accepts a string as readily as bytes', () => {
    expect(parseFeed(minimal, { url: URL }).source.name).toBe('Example')
  })

  it.each([
    ['', 'empty'],
    ['   \n ', 'empty'],
    ['<!DOCTYPE html><html><body>nope</body></html>', 'html'],
    ['  <html></html>', 'html'],
    ['not json at all', 'not-json'],
    ['[1,2,3]', 'not-a-feed'],
    ['"a string"', 'not-a-feed'],
    ['{"unrelated":true}', 'not-a-feed']
  ])('throws for %s with reason %s', (body, reason) => {
    expect(reasonOf(body)).toBe(reason)
  })

  it('carries the URL on the error, so a log line identifies the source', () => {
    try {
      parseFeed(bytes(''), { url: URL })
    } catch (error) {
      expect((error as FeedError).url).toBe(URL)
    }
  })

  // A feed with an apps array but no name is still a feed; plenty in the corpus are.
  it('accepts a feed with apps and no name', () => {
    expect(parseFeed(bytes('{"apps":[]}'), { url: URL }).source.name).toBe(URL)
  })
})

describe('the source level', () => {
  it('computes the id from the fetch URL, not from the body', () => {
    const result = parseFeed(bytes(JSON.stringify({ identifier: 'lies', name: 'X', apps: [] })), {
      url: 'https://WWW.Example.com/feed.json'
    })
    expect(result.source.id).toBe('example.com/feed.json')
  })

  it('keeps a differing sourceURL for display and warns', () => {
    const result = parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], sourceURL: 'https://other.test/f.json' })), {
      url: URL
    })
    expect(result.source.sourceURL).toBe('https://other.test/f.json')
    expect(result.warnings.map((warning) => warning.code)).toContain('source-url-mismatch')
  })

  it('does not warn when sourceURL agrees with where we fetched it', () => {
    expect(codes(JSON.stringify({ name: 'X', apps: [], sourceURL: URL }))).not.toContain('source-url-mismatch')
  })

  it('converts a hex tint into oklch and says it had no hash', () => {
    const result = parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], tintColor: '1a2b3c' })), { url: URL })
    expect(result.source.tintColor).toMatch(/^oklch\(/)
    expect(result.warnings.map((warning) => warning.code)).toContain('tint-no-hash')
  })

  it('reports each unknown key once, by name', () => {
    const warnings = parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], crypto: 'x', fediUsername: 'y' })), {
      url: URL
    }).warnings.filter((warning) => warning.code === 'unknown-key')
    expect(warnings.map((warning) => warning.detail).toSorted()).toEqual(['crypto', 'fediUsername'])
  })

  it('keeps what the feed says about its own nsfw, and does not call the key unknown', () => {
    const result = parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], nsfw: true })), { url: URL })
    expect(result.source.nsfw).toBe(true)
    expect(result.warnings).toEqual([])
    expect(parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], nsfw: false })), { url: URL }).source.nsfw).toBe(false)
  })

  it('ignores an nsfw that is not a yes or a no', () => {
    const result = parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], nsfw: 'maybe' })), { url: URL })
    expect(result.source).not.toHaveProperty('nsfw')
  })

  it('reads news, dropping entries that cannot be one', () => {
    const result = parseFeed(
      bytes(
        JSON.stringify({
          name: 'X',
          apps: [],
          news: [
            { identifier: 'n1', title: 'Hello', date: '2026-09-02' },
            { title: 'no identifier', date: '2026-09-02' },
            'not an object'
          ]
        })
      ),
      { url: URL }
    )
    expect(result.news).toHaveLength(1)
    expect(result.news[0]).toMatchObject({ identifier: 'n1', date: '2026-09-02T00:00:00.000Z' })
  })
})

describe('purity', () => {
  it('gives deeply equal output for the same input twice', () => {
    expect(parseFeed(bytes(minimal), { url: URL })).toEqual(parseFeed(bytes(minimal), { url: URL }))
  })

  // The result is written to a database and served from a cache; a Date or a function would not survive either.
  it('returns something that survives a JSON round trip unchanged', () => {
    const result = parseFeed(bytes(minimal), { url: URL })
    const stored = JSON.stringify(result)
    expect(JSON.parse(stored)).toEqual(result)
  })
})

describe('a bundle identifier that something else names', () => {
  it('is read without the spaces around it, so that it still finds its app', () => {
    const parsed = parseFeed(
      JSON.stringify({
        name: 'Example',
        featuredApps: [' com.example.app', 'com.example.app', ' '],
        apps: [{ bundleIdentifier: 'com.example.app ', name: 'Example' }],
        news: [{ identifier: 'one', title: 'One', date: '2026-01-01', appID: 'com.example.app ' }]
      }),
      { url: 'https://example.com/apps.json' }
    )

    expect(parsed.source.featuredApps).toEqual(['com.example.app'])
    expect(parsed.news[0]?.appID).toBe('com.example.app')
  })
})

describe('a link that only its source explains', () => {
  const feed = (...links: string[]) =>
    parseFeed(
      JSON.stringify({
        name: 'Example',
        apps: links.map((downloadURL, index) => ({
          bundleIdentifier: `com.example.app${index}`,
          name: 'Example',
          versions: [{ version: '1.0', date: '2026-01-01', downloadURL, size: 1 }]
        }))
      }),
      { url: URL }
    ).apps.map((app) => app.versions[0]?.kind)

  it('is given the kind of a PAL source, so that nothing downstream has to look at the source again', () => {
    expect(feed('https://example.com/adps/a/2_0_2', 'https://example.com/adps/a/2_0_b/manifest.json')).toEqual([
      'pal',
      undefined
    ])
  })

  it('is left alone where the source has an ipa', () => {
    expect(
      feed('https://example.com/a/2_0', 'https://example.com/a/2_0_b/manifest.json', 'https://example.com/a.ipa')
    ).toEqual([undefined, undefined, undefined])
  })
})
