import { describe, expect, it } from 'vitest'
import type { FlagReviewSource } from '@altshelf/db/repository/sources'
import { suggestFlags } from '../src/flag-suggestions.ts'

const FACTS = new Map([
  ['com.google.ios.youtube', { genre: 'Photo & Video', artist: 'Google' }],
  ['com.burbn.instagram', { genre: 'Photo & Video', artist: 'Instagram, Inc.' }],
  ['com.spotify.client', { genre: 'Music', artist: 'Spotify' }]
])

/** Three App Store apps, each under the name of whoever changed it. */
const TWEAKED = [...FACTS.keys()].map((bundleId) => ({ bundleId, developer: 'Someone Else' }))

const source = (over: Partial<FlagReviewSource> = {}): FlagReviewSource => ({
  slug: 'example',
  trust: 'unverified',
  flags: [],
  feedNsfw: false,
  apps: [],
  ...over
})

const suggest = (...sources: FlagReviewSource[]) => suggestFlags({ sources, appStoreFacts: FACTS })

describe('suggestFlags, from what a feed says of itself', () => {
  it('proposes nsfw for a feed that declares it and has no such flag', () => {
    expect(suggest(source({ feedNsfw: true }))).toEqual([
      { slug: 'example', flag: 'nsfw', evidence: 'the feed declares nsfw: true' }
    ])
  })

  it('proposes nothing a reviewer has already decided', () => {
    expect(suggest(source({ feedNsfw: true, flags: ['nsfw'] }))).toEqual([])
  })

  it('takes a developer’s own feed at its word too', () => {
    expect(suggest(source({ feedNsfw: true, trust: 'developer' })).map((row) => row.flag)).toEqual(['nsfw'])
  })
})

describe('suggestFlags, from App Store apps under another name', () => {
  it('proposes tweaked for three of them, with the count and the first', () => {
    expect(suggest(source({ apps: TWEAKED }))).toEqual([
      {
        slug: 'example',
        flag: 'tweaked',
        evidence:
          '3 App Store apps published here by someone other than their developer, such as com.google.ios.youtube'
      }
    ])
  })

  it('proposes nothing for two', () => {
    expect(suggest(source({ apps: TWEAKED.slice(0, 2) }))).toEqual([])
  })

  it('compares the names trimmed and without case', () => {
    const own = { bundleId: 'com.google.ios.youtube', developer: '  GOOGLE ' }
    expect(suggest(source({ apps: [own, ...TWEAKED.slice(1)] }))).toEqual([])
  })

  it('counts neither an app without a developer nor one the App Store does not have', () => {
    const apps = [
      ...TWEAKED.slice(0, 2),
      { bundleId: 'com.spotify.client', developer: null },
      { bundleId: 'com.spotify.client', developer: ' ' },
      { bundleId: 'com.sideload.only', developer: 'Someone Else' }
    ]
    expect(suggest(source({ apps }))).toEqual([])
  })

  it.each(['official', 'developer'] as const)('proposes nothing for an %s source', (trust) => {
    expect(suggest(source({ trust, apps: TWEAKED }))).toEqual([])
  })

  it('proposes nothing for a source already flagged tweaked', () => {
    expect(suggest(source({ flags: ['tweaked'], apps: TWEAKED }))).toEqual([])
  })

  it('still proposes it for a source flagged for something else', () => {
    expect(suggest(source({ flags: ['nsfw'], apps: TWEAKED })).map((row) => row.flag)).toEqual(['tweaked'])
  })
})

it('keeps the sources in the order they came, nsfw before tweaked', () => {
  const found = suggest(source({ slug: 'one', feedNsfw: true, apps: TWEAKED }), source({ slug: 'two', apps: TWEAKED }))
  expect(found.map((row) => `${row.slug} ${row.flag}`)).toEqual(['one nsfw', 'one tweaked', 'two tweaked'])
})
