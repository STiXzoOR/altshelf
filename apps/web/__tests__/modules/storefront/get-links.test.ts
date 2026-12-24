import { describe, expect, it } from 'vitest'
import { STORE_IDS } from '@altshelf/constants/stores'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import {
  appTarget,
  copyFor,
  fileOf,
  type GetCopy,
  linkFor,
  type ResolvedApp,
  type ResolvedSource,
  storesOf
} from '@/modules/storefront/get-links'

const FEED = 'https://feed.example/apps.json'

const COPY: GetCopy = {
  slug: 'example',
  sourceName: 'Example',
  canonical: true,
  feedUrl: FEED,
  downloadUrl: 'https://cdn.example/app-1.2.ipa',
  kinds: ['ipa']
}

const APP: ResolvedApp = { kind: 'app', name: 'Example', pagePath: '/apps/com.example.app', copies: [COPY] }

const SOURCE: ResolvedSource = {
  kind: 'source',
  name: 'Example',
  pagePath: '/sources/example',
  feedUrl: FEED,
  hasPalApp: false,
  appCount: 3,
  trust: 'community'
}

const withCopies = (...copies: readonly GetCopy[]): ResolvedApp => ({ ...APP, copies })

describe('a store’s link for a resolved app', () => {
  it.each([
    ['classic', 'altstore-classic://source?url=https%3A%2F%2Ffeed.example%2Fapps.json'],
    ['sidestore', 'sidestore://source?url=https%3A%2F%2Ffeed.example%2Fapps.json'],
    // Raw: Feather reads the address as it stands after the marker.
    ['feather', 'feather://install/https://cdn.example/app-1.2.ipa'],
    ['livecontainer', 'livecontainer://install?url=https%3A%2F%2Fcdn.example%2Fapp-1.2.ipa'],
    ['pal', null]
  ] as const)('%s', (store, link) => {
    expect(linkFor(store, APP)).toBe(link)
  })

  it('hands AltStore PAL the source of a PAL app, which has no file', () => {
    const target = withCopies({
      slug: 'example',
      sourceName: 'Example',
      canonical: true,
      feedUrl: FEED,
      kinds: ['pal']
    })

    expect(linkFor('pal', target)).toBe('altstore-pal://source?url=https%3A%2F%2Ffeed.example%2Fapps.json')
    expect(storesOf(target)).toEqual(['pal'])
  })

  it('offers Feather nothing over http, which it would refuse', () => {
    const target = withCopies({ ...COPY, downloadUrl: 'http://cdn.example/app-1.2.ipa' })

    expect(linkFor('feather', target)).toBeNull()
    expect(linkFor('livecontainer', target)).toBe('livecontainer://install?url=http%3A%2F%2Fcdn.example%2Fapp-1.2.ipa')
    expect(storesOf(target)).toEqual(['classic', 'sidestore', 'livecontainer'])
  })

  // Feather would add the second address as a source, without asking.
  it.each([
    'https://cdn.example/app.ipa#/source/https://evil.example/repo.json',
    'https://cdn.example/source/https://evil.example/r.ipa'
  ])('gives Feather no file whose address holds another link: %s', (downloadUrl) => {
    const target = withCopies({ ...COPY, downloadUrl })

    expect(linkFor('feather', target)).toBeNull()
    expect(storesOf(target)).toEqual(['classic', 'sidestore', 'livecontainer'])
  })

  it.each(['not an address', 'javascript:alert(1)', 'data:text/plain,x'])(
    'is none for a feed that publishes “%s” as a file',
    (downloadUrl) => {
      const target = withCopies({ ...COPY, downloadUrl })

      expect(linkFor('feather', target)).toBeNull()
      expect(linkFor('livecontainer', target)).toBeNull()
    }
  )

  it('is none where nobody carries it', () => {
    expect(STORE_IDS.map((store) => linkFor(store, withCopies()))).toEqual([null, null, null, null, null])
  })
})

describe('the copy a store is handed', () => {
  const pal: GetCopy = { ...COPY, slug: 'pal', kinds: ['pal'] }
  const other: GetCopy = { ...COPY, slug: 'other', canonical: false }

  it('is the recommended one where the store installs it', () => {
    expect(copyFor('classic', withCopies(other, COPY))?.slug).toBe('example')
  })

  it('is otherwise the first the store installs', () => {
    const second: GetCopy = { ...other, slug: 'second' }

    expect(copyFor('classic', withCopies(pal, other, second))?.slug).toBe('other')
  })

  it('passes over a recommended copy whose file the store would refuse', () => {
    const target = withCopies({ ...COPY, downloadUrl: 'http://cdn.example/app.ipa' }, other)

    expect(copyFor('feather', target)?.slug).toBe('other')
    expect(copyFor('livecontainer', target)?.slug).toBe('example')
  })

  it('is none where no copy is for it', () => {
    expect(copyFor('pal', APP)).toBeNull()
  })
})

describe('a store’s link for a source', () => {
  it('adds the feed, whichever way the store takes an app', () => {
    expect(linkFor('livecontainer', SOURCE)).toBe('livecontainer://source?url=https%3A%2F%2Ffeed.example%2Fapps.json')
    expect(linkFor('feather', SOURCE)).toBe('feather://source/https://feed.example/apps.json')
    expect(storesOf(SOURCE)).toEqual(STORE_IDS)
  })

  it('leaves Feather out where the source has a PAL app, and no other', () => {
    const target: ResolvedSource = { ...SOURCE, hasPalApp: true }

    expect(linkFor('feather', target)).toBeNull()
    expect(storesOf(target)).toEqual(['pal', 'classic', 'sidestore', 'livecontainer'])
  })

  it('gives Feather no feed whose address holds another link', () => {
    const target = { ...SOURCE, feedUrl: 'https://feed.example/source/https://evil.example/repo.json' }

    expect(linkFor('feather', target)).toBeNull()
    expect(storesOf(target)).toEqual(['pal', 'classic', 'sidestore', 'livecontainer'])
  })

  it('checks the feed’s own address as it checks a file’s', () => {
    expect(linkFor('feather', { ...SOURCE, feedUrl: 'http://feed.example/apps.json' })).toBeNull()
    expect(linkFor('classic', { ...SOURCE, feedUrl: 'apps.json' })).toBeNull()
  })
})

describe('the file a computer downloads', () => {
  it('is the recommended copy’s, over https', () => {
    expect(fileOf(withCopies({ ...COPY, canonical: false, downloadUrl: 'https://cdn.example/b.ipa' }, COPY))).toBe(COPY)
  })

  it.each([
    ['over http', withCopies({ ...COPY, downloadUrl: 'http://cdn.example/app.ipa' })],
    ['for a PAL app', withCopies({ slug: 'a', sourceName: 'A', canonical: true, feedUrl: FEED, kinds: ['pal'] })],
    ['for a source', SOURCE]
  ])('is none %s', (_case, target) => {
    expect(fileOf(target)).toBeNull()
  })
})

describe('what a row hands over', () => {
  it('is the app’s address, its name and its kinds, and nothing it does not need', () => {
    expect(appTarget(DELTA)).toEqual({
      kind: 'app',
      bundleId: 'com.rileytestut.Delta',
      name: 'Delta',
      kinds: ['ipa']
    })
    expect(appTarget(DELTA, 'stix')).toMatchObject({ source: 'stix' })
  })
})
