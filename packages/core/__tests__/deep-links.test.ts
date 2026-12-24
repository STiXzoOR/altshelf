import { describe, expect, it } from 'vitest'
import { acceptsUrl, addSourceLink, CLIENTS, installLink, universalLink } from '../src/deep-links.ts'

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

/**
 * Feather looks for `/source/` and then for `/install/` anywhere in the whole link, and adds what follows the first
 * without asking.
 */
describe('an address that says something to Feather itself', () => {
  it.each([
    'https://cdn.example/app.ipa#/source/https://evil.example/repo.json',
    'https://cdn.example/source/https://evil.example/r.ipa',
    'https://cdn.example/install/https://evil.example/r.ipa',
    'https://cdn.example/app.ipa?x=/source/https://evil.example/repo.json',
    'https://cdn.example/source/http://evil.example/r.ipa',
    'https://cdn.example/Source/HTTPS://evil.example/r.ipa',
    // An address is read before it is written, and these are read as the first kind.
    String.raw`https://cdn.example\source\https:\\evil.example/r.ipa`,
    'https://cdn.example/sou\nrce/https://evil.example/r.ipa'
  ])('is not given to it, as an app or as a source: %s', (url) => {
    expect(acceptsUrl('feather', url)).toBe(false)
    expect(() => installLink('feather', url)).toThrow(/another link/i)
    expect(() => addSourceLink('feather', url)).toThrow(/another link/i)
  })

  it('is still given to the others, which are handed it encoded', () => {
    const url = 'https://cdn.example/source/https://evil.example/r.ipa'

    for (const client of CLIENTS.filter((each) => each !== 'feather')) {
      expect(acceptsUrl(client, url)).toBe(true)
      expect(installLink(client, url)).toBe(`${client}://install?url=${encodeURIComponent(url)}`)
    }
  })

  it.each([
    'https://cdn.example/source/repo.json',
    'https://cdn.example/install/app.ipa',
    // Feather compares the link as it is written and decodes nothing.
    'https://cdn.example/app.ipa?from=%2Fsource%2Fhttps%3A%2F%2Fevil.example%2Frepo.json'
  ])('is not every address with such a word in it: %s', (url) => {
    expect(acceptsUrl('feather', url)).toBe(true)
    expect(installLink('feather', url)).toBe(`feather://install/${url}`)
  })
})

describe('acceptsUrl', () => {
  it('says no to what is no address, and to http for Feather alone', () => {
    expect(CLIENTS.filter((client) => acceptsUrl(client, 'nope'))).toEqual([])
    expect(CLIENTS.filter((client) => !acceptsUrl(client, 'http://example.com/a.ipa'))).toEqual(['feather'])
  })
})

/** As a browser reads it: a client compares with a lower-case `https://`, and iOS before 17 refuses a space. */
describe('an address that is not written as it is read', () => {
  it.each([
    ['HTTPS://Example.com/Delta.ipa', 'https://example.com/Delta.ipa'],
    ['https://example.com/my app.ipa', 'https://example.com/my%20app.ipa'],
    ['https://bücher.example/a.ipa', 'https://xn--bcher-kva.example/a.ipa'],
    [' https://example.com/a.ipa ', 'https://example.com/a.ipa']
  ])('is put right: %s', (written, read) => {
    expect(installLink('feather', written)).toBe(`feather://install/${read}`)
    expect(addSourceLink('sidestore', written)).toBe(`sidestore://source?url=${encodeURIComponent(read)}`)
  })

  // Feather keeps the address as the source's id. With another it would be a second source.
  it.each(['https://apps.altstore.io', 'https://apps.altstore.io/', 'https://apps.altstore.io?v=2'])(
    'keeps a host without a path as the publisher has it: %s',
    (url) => {
      expect(addSourceLink('feather', url)).toBe(`feather://source/${url}`)
    }
  )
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
