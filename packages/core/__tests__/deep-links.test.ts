import { describe, expect, it } from 'vitest'
import { addSourceLink, CLIENTS, installLink, universalLink } from '../src/deep-links.ts'

const FEED = 'https://apps.altstore.io/feed.json'
const IPA = 'https://example.com/delta.ipa'

describe('addSourceLink', () => {
  it.each([
    ['altstore-classic', 'altstore-classic://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['altstore-pal', 'altstore-pal://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['sidestore', 'sidestore://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['livecontainer', 'livecontainer://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['feather', 'feather://source/https://apps.altstore.io/feed.json']
  ] as const)('builds the %s source link', (client, expected) => {
    expect(addSourceLink(client, FEED)).toBe(expected)
  })

  it('covers every client it claims to support', () => {
    for (const client of CLIENTS) {
      expect(addSourceLink(client, FEED)).toMatch(new RegExp(`^${client}://source[?/]`))
    }
  })

  it('encodes a URL that already carries a query', () => {
    expect(addSourceLink('altstore-classic', 'https://example.com/f.json?v=2')).toBe(
      'altstore-classic://source?url=https%3A%2F%2Fexample.com%2Ff.json%3Fv%3D2'
    )
  })

  it('refuses something that is not an absolute URL', () => {
    expect(() => addSourceLink('altstore-classic', 'not a url')).toThrow(/absolute/i)
  })

  it('gives Feather the raw address, query and all', () => {
    expect(addSourceLink('feather', 'https://example.com/f.json?v=2')).toBe(
      'feather://source/https://example.com/f.json?v=2'
    )
  })

  it('refuses Feather a feed that is not https', () => {
    expect(() => addSourceLink('feather', 'http://example.com/f.json')).toThrow(/https/i)
  })
})

describe('installLink', () => {
  it.each([
    ['altstore-pal', 'altstore-pal://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['altstore-classic', 'altstore-classic://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['sidestore', 'sidestore://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['livecontainer', 'livecontainer://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['feather', 'feather://install/https://example.com/delta.ipa']
  ] as const)('builds the %s install link', (client, expected) => {
    expect(installLink(client, IPA)).toBe(expected)
  })

  it('refuses Feather an http address', () => {
    expect(() => installLink('feather', 'http://example.com/a.ipa')).toThrow(/https/i)
  })

  it('refuses something that is not an absolute URL', () => {
    expect(() => installLink('sidestore', 'nope')).toThrow(/absolute/i)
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
