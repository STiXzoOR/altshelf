import { describe, expect, it } from 'vitest'
import { addSourceLink, CLIENTS, universalLink } from '../src/deep-links.ts'

const FEED = 'https://apps.altstore.io/feed.json'

describe('addSourceLink', () => {
  it.each([
    ['altstore', 'altstore://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['altstore-pal', 'altstore-pal://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['sidestore', 'sidestore://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json']
  ] as const)('builds the %s link', (client, expected) => {
    expect(addSourceLink(client, FEED)).toBe(expected)
  })

  it('covers every client it claims to support', () => {
    for (const client of CLIENTS) {
      expect(addSourceLink(client, FEED)).toContain('://source?url=')
    }
  })

  it('encodes a URL that already carries a query', () => {
    expect(addSourceLink('altstore', 'https://example.com/f.json?v=2')).toBe(
      'altstore://source?url=https%3A%2F%2Fexample.com%2Ff.json%3Fv%3D2'
    )
  })

  it('refuses something that is not an absolute URL', () => {
    expect(() => addSourceLink('altstore', 'not a url')).toThrow(/absolute/i)
  })
})

describe('universalLink', () => {
  it('drops the scheme and keeps host and path', () => {
    expect(universalLink(FEED)).toBe('https://altstore.io/source/apps.altstore.io/feed.json')
  })

  it('carries an app and a version when asked', () => {
    expect(universalLink(FEED, { app: 'com.example.app', version: '1.2.3' })).toBe(
      'https://altstore.io/source/apps.altstore.io/feed.json?app=com.example.app&version=1.2.3'
    )
  })

  it('carries an app on its own', () => {
    expect(universalLink(FEED, { app: 'com.example.app' })).toBe(
      'https://altstore.io/source/apps.altstore.io/feed.json?app=com.example.app'
    )
  })

  // The landing page ignores a version with no app, so accepting one would build a link that quietly does less
  // than the caller asked for.
  it('refuses a version without an app', () => {
    expect(() => universalLink(FEED, { version: '1.2.3' })).toThrow(/without an app/i)
  })
})
