import { describe, expect, it } from 'vitest'
import {
  type AppSubject,
  breadcrumbs,
  collection,
  organization,
  softwareApplication,
  webSite
} from '@/modules/seo/structured-data'

const DELTA: AppSubject = {
  path: '/apps/com.rileytestut.Delta',
  name: 'Delta',
  description: 'Classic games, one app.',
  iconUrl: 'https://cdn.example/delta.png',
  category: 'games',
  developer: 'Riley Testut',
  latest: { version: '1.7.1', date: '2026-09-01T00:00:00.000Z', minOs: '15.0' },
  labels: []
}

describe('the site', () => {
  it('is a website a search can be sent to', () => {
    expect(webSite()).toEqual({
      '@type': 'WebSite',
      name: 'AltShelf',
      url: 'https://altshelf.app',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: 'https://altshelf.app/apps?q={search_term_string}' },
        'query-input': 'required name=search_term_string'
      }
    })
  })

  it('is published by an organisation with the icon for a logo', () => {
    expect(organization()).toEqual({
      '@type': 'Organization',
      name: 'AltShelf',
      url: 'https://altshelf.app',
      logo: 'https://altshelf.app/icons/icon-512.png',
      sameAs: ['https://github.com/STiXzoOR/altshelf']
    })
  })
})

describe('an app', () => {
  it('says what its feed says', () => {
    expect(softwareApplication(DELTA)).toEqual({
      '@type': 'SoftwareApplication',
      name: 'Delta',
      url: 'https://altshelf.app/apps/com.rileytestut.Delta',
      description: 'Classic games, one app.',
      image: 'https://cdn.example/delta.png',
      operatingSystem: 'iOS 15.0',
      applicationCategory: 'GameApplication',
      softwareVersion: '1.7.1',
      dateModified: '2026-09-01',
      author: { '@type': 'Organization', name: 'Riley Testut' },
      offers: { '@type': 'Offer', price: 0 }
    })
  })

  it('leaves out whatever the feed does not say, and never makes up a rating', () => {
    expect(softwareApplication({ path: '/apps/a', name: 'A', labels: [] })).toEqual({
      '@type': 'SoftwareApplication',
      name: 'A',
      url: 'https://altshelf.app/apps/a',
      operatingSystem: 'iOS',
      offers: { '@type': 'Offer', price: 0 }
    })
  })

  it('has no price where the feed asks for a pledge, because the pledge is not the app’s price', () => {
    expect(softwareApplication({ ...DELTA, labels: ['patreon'] })).not.toHaveProperty('offers')
  })

  it('has no picture where the page blurs it', () => {
    expect(softwareApplication({ ...DELTA, labels: ['mature'] })).not.toHaveProperty('image')
  })

  it('names no category for an app nobody filed', () => {
    expect(softwareApplication({ ...DELTA, category: 'other' })).not.toHaveProperty('applicationCategory')
  })

  it.each(['', 'http://cdn.example/a.png', 'not an address'])('takes no picture from %j', (iconUrl) => {
    expect(softwareApplication({ ...DELTA, iconUrl })).not.toHaveProperty('image')
  })

  it.each(['iOS 15', '15.0+', ''])('takes no version of iOS from %j', (minOs) => {
    expect(softwareApplication({ ...DELTA, latest: { version: '1', minOs } }).operatingSystem).toBe('iOS')
  })

  it('has no date its feed set in the future', () => {
    const now = new Date('2026-08-01T00:00:00.000Z')

    expect(softwareApplication({ ...DELTA, now })).not.toHaveProperty('dateModified')
  })

  it('keeps a publisher’s book to a line or two, and turns no words around', () => {
    const app = softwareApplication({
      ...DELTA,
      name: '\u202EDelta\u202C',
      description: `One\n\ntwo ${'x '.repeat(900)}`
    })

    expect(app.name).toBe('Delta')
    expect(String(app.description)).toMatch(/^One two x/)
    expect(String(app.description).length).toBeLessThanOrEqual(301)
  })
})

describe('a list', () => {
  it('is a page about its items, each at its own address and in the page’s order', () => {
    expect(
      collection('en-GB', {
        path: '/games',
        name: 'Games',
        description: 'Every game.',
        items: [
          { name: 'Delta', path: '/apps/com.rileytestut.Delta' },
          { name: 'Clip', path: '/apps/com.rileytestut.Clip' }
        ]
      })
    ).toEqual({
      '@type': 'CollectionPage',
      name: 'Games',
      url: 'https://altshelf.app/games',
      description: 'Every game.',
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Delta', url: 'https://altshelf.app/apps/com.rileytestut.Delta' },
          { '@type': 'ListItem', position: 2, name: 'Clip', url: 'https://altshelf.app/apps/com.rileytestut.Clip' }
        ]
      }
    })
  })

  it('names an item once, and not every one of a thousand', () => {
    const items = Array.from({ length: 1000 }, (_, index) => ({ name: 'An app', path: `/apps/${index % 500}` }))
    const list = collection('en-GB', { path: '/games', name: 'Games', description: 'Every game.', items })

    expect(list.mainEntity.itemListElement).toHaveLength(48)
    expect(new Set(list.mainEntity.itemListElement.map((item) => item.url)).size).toBe(48)
  })
})

describe('the way to a page', () => {
  it('begins at the site and ends at the page', () => {
    expect(
      breadcrumbs('en-GB', [
        { name: 'Sources', path: '/sources' },
        { name: 'STiX', path: '/sources/stix' }
      ])
    ).toEqual({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'AltShelf', item: 'https://altshelf.app' },
        { '@type': 'ListItem', position: 2, name: 'Sources', item: 'https://altshelf.app/sources' },
        { '@type': 'ListItem', position: 3, name: 'STiX', item: 'https://altshelf.app/sources/stix' }
      ]
    })
  })
})
