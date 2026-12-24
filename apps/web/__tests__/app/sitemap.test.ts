import { afterEach, describe, expect, it, vi } from 'vitest'
import manifest from '@/app/manifest'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { resetHub, stubHub } from '../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

afterEach(() => {
  resetHub()
})

describe('the sitemap', () => {
  it('lists the hub’s own pages', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)

    expect(urls).toContain('https://altshelf.app')
    expect(urls).toContain('https://altshelf.app/apps')
    expect(urls).toContain('https://altshelf.app/games')
    expect(urls).toContain('https://altshelf.app/games/sources')
    expect(urls).toContain('https://altshelf.app/games/emulators')
    expect(urls).toContain('https://altshelf.app/catalogue')
    expect(urls).toContain('https://altshelf.app/sources')
    expect(urls).toContain('https://altshelf.app/about')
  })

  it.each(['/guide', '/status'])('lists %s, in every language', async (path) => {
    const page = (await sitemap()).find((entry) => entry.url === `https://altshelf.app${path}`)

    expect(page?.alternates?.languages).toEqual({
      'en-GB': `https://altshelf.app${path}`,
      de: `https://altshelf.app/de${path}`
    })
  })

  it('lists sources and canonical apps', async () => {
    const urls = (await sitemap()).map((entry) => entry.url)

    expect(urls).toContain('https://altshelf.app/sources/stix')
    expect(urls).toContain('https://altshelf.app/apps/com.rileytestut.Delta')
  })

  it('emits one alternate per locale with the unprefixed default as canonical', async () => {
    // §18.5. The default locale's URL is the bare one, because its prefix is hidden.
    const home = (await sitemap()).find((entry) => entry.url === 'https://altshelf.app')

    expect(home?.alternates?.languages).toMatchObject({ 'en-GB': 'https://altshelf.app' })
  })

  it('says nothing about a catalogue it cannot read, rather than failing the whole file', async () => {
    // A sitemap that throws is a sitemap no crawler gets. The hub's own pages are still worth serving.
    stubHub({
      directory: async () => {
        throw new Error('the database is down')
      }
    })

    expect((await sitemap()).map((entry) => entry.url)).toContain('https://altshelf.app')
  })
})

describe('robots', () => {
  it('disallows the API', () => {
    expect(robots().rules).toContainEqual(expect.objectContaining({ disallow: '/api/' }))
  })

  it('points at the sitemap', () => {
    expect(robots().sitemap).toBe('https://altshelf.app/sitemap.xml')
  })
})

describe('the manifest', () => {
  it('names the site and carries an icon', () => {
    expect(manifest().name).toBe('AltShelf')
    expect(manifest().icons?.length).toBeGreaterThan(0)
  })
})
