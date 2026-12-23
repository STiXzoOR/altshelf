import { describe, expect, it } from 'vitest'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { newsTable } from '@altshelf/db/schema/news'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { artworkIn } from '../../../scripts/sync-image-hosts.ts'
import { BUNDLE_ID, seedApp, seedSource, withCatalogDb } from '../../helpers/catalog-db.ts'

/** Which pictures count when `images:sync` ranks their hosts (amendment 41 of the redesign plan). */
describe('the artwork of a catalogue', () => {
  it('is every app’s icon and first three screenshots, and every source’s icon, header and news', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.update(sourcesTable).set({ headerUrl: 'https://s.example/header.png' })
      await seedApp(db)
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta',
        iconUrl: 'https://a.example/icon.png',
        screenshots: [1, 2, 3, 4].map((index) => ({ device: 'iphone', url: `https://a.example/${index}.png` }))
      })
      await db.insert(newsTable).values([
        { sourceId: 'stix.example', identifier: 'one', title: 'One', imageUrl: 'https://n.example/1.png' },
        { sourceId: 'stix.example', identifier: 'two', title: 'Two' }
      ])

      const artwork = await artworkIn(db)
      const urlsOf = (kind: keyof typeof artwork) => artwork[kind].map((picture) => picture.url)

      expect(urlsOf('icons')).toEqual(['https://a.example/icon.png'])
      expect(urlsOf('screenshots')).toEqual([1, 2, 3].map((index) => `https://a.example/${index}.png`))
      expect(artwork.screenshots[0]?.weight).toBeCloseTo(1 / 3)
      expect(urlsOf('sources')).toEqual(['https://cdn.example.invalid/icon.png', 'https://s.example/header.png'])
      expect(urlsOf('news')).toEqual(['https://n.example/1.png'])
    })
  })

  it('is not that of a source that asked to be removed', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })
      await db.insert(newsTable).values({
        sourceId: 'stix.example',
        identifier: 'one',
        title: 'One',
        imageUrl: 'https://n.example/1.png'
      })

      const artwork = await artworkIn(db)

      expect([...artwork.sources, ...artwork.news]).toEqual([])
    })
  })
})
