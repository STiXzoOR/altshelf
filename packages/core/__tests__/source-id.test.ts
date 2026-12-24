import { describe, expect, it } from 'vitest'
import { normalizeSourceId, slugify } from '../src/source-id.ts'

describe('normalizeSourceId', () => {
  it.each([
    ['https://apps.altstore.io', 'apps.altstore.io'],
    ['https://apps.altstore.io/', 'apps.altstore.io'],
    ['https://www.apps.altstore.io/', 'apps.altstore.io'],
    ['HTTPS://Apps.AltStore.IO/Feed.json', 'apps.altstore.io/feed.json'],
    ['https://apps.altstore.io//a//b/', 'apps.altstore.io/a/b'],
    ['https://apps.altstore.io:443/x', 'apps.altstore.io/x'],
    ['http://apps.altstore.io:80/x', 'apps.altstore.io/x'],
    ['https://apps.altstore.io:8443/x', 'apps.altstore.io:8443/x'],
    ['https://apps.altstore.io/x?y=1#z', 'apps.altstore.io/x'],
    ['http://apps.altstore.io/x', 'apps.altstore.io/x']
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeSourceId(input)).toBe(expected)
  })

  it('treats two spellings of one address as one source', () => {
    expect(normalizeSourceId('https://www.Example.com/feed/')).toBe(normalizeSourceId('http://example.com//feed'))
  })

  // "www." is stripped only as a leading label. A host that merely contains it is a different host.
  it('does not strip www from the middle of a host', () => {
    expect(normalizeSourceId('https://cdn.www.example.com/f')).toBe('cdn.www.example.com/f')
  })

  it('keeps a path that is only a slash out of the id', () => {
    expect(normalizeSourceId('https://example.com/')).toBe('example.com')
  })

  it('throws on something that is not an absolute URL', () => {
    expect(() => normalizeSourceId('not a url')).toThrow(/invalid url/i)
    expect(() => normalizeSourceId('/relative/path')).toThrow(/invalid url/i)
  })
})

describe('slugify', () => {
  it.each([
    ['UTM', 'utm'],
    ['Provenance EMU', 'provenance-emu'],
    ['  Spaced  Out  ', 'spaced-out'],
    ['Ünïcodé Ápps', 'unicode-apps'],
    [String.raw`a/b\c`, 'a-b-c'],
    ['Already-Hyphenated', 'already-hyphenated'],
    ['trailing---hyphens---', 'trailing-hyphens']
  ])('slugifies %s to %s', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })

  it('produces only the characters the registry allows', () => {
    expect(slugify('!!! Weird ??? Name !!!')).toMatch(/^[a-z0-9-]+$/)
  })

  it('returns an empty string when there is nothing sluggable, so the caller must decide', () => {
    expect(slugify('!!!')).toBe('')
    expect(slugify('')).toBe('')
  })
})
