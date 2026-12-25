import { afterEach, describe, expect, it, vi } from 'vitest'
import { pageMetadata } from '@/modules/storefront/metadata'

const request = vi.hoisted(() => ({ locale: 'en-GB' }))

vi.mock('next-intl/server', () => ({ getLocale: async () => request.locale }))

afterEach(() => {
  request.locale = 'en-GB'
})

const NEWS = { title: 'News', description: 'What is new.', canonical: '/news' }

describe('what a page tells a link preview', () => {
  it('is its words, its address, its site and a picture of its own', async () => {
    expect((await pageMetadata(NEWS)).openGraph).toEqual({
      type: 'website',
      siteName: 'AltShelf',
      title: 'News',
      description: 'What is new.',
      url: '/news',
      images: [{ url: '/news/opengraph-image', width: 1200, height: 630, type: 'image/png', alt: 'News: What is new.' }]
    })
  })

  it('asks for the large picture', async () => {
    expect((await pageMetadata(NEWS)).twitter).toEqual({ card: 'summary_large_image' })
  })
})

describe('what a page tells a search engine', () => {
  it('has an address of its own in each language, where its words are ours', async () => {
    request.locale = 'el'

    expect((await pageMetadata(NEWS)).alternates).toMatchObject({ canonical: '/el/news' })
    expect((await pageMetadata({ ...NEWS, canonical: '/' })).alternates).toMatchObject({ canonical: '/el' })
    expect((await pageMetadata(NEWS)).openGraph).toMatchObject({
      url: '/el/news',
      images: [{ url: '/el/news/opengraph-image' }]
    })
  })

  it('names its other languages, on the further pages of a list too, which no sitemap has', async () => {
    const list = { ...NEWS, canonical: '/categories/utilities/sources/2' }
    const languages = {
      'en-GB': '/categories/utilities/sources/2',
      de: '/de/categories/utilities/sources/2',
      el: '/el/categories/utilities/sources/2',
      es: '/es/categories/utilities/sources/2',
      fr: '/fr/categories/utilities/sources/2',
      'pt-BR': '/pt-BR/categories/utilities/sources/2',
      'x-default': '/categories/utilities/sources/2'
    }

    // The same from each of them, or a search engine believes none.
    for (const locale of ['en-GB', 'de', 'pt-BR'] as const) {
      request.locale = locale
      expect((await pageMetadata(list)).alternates).toEqual({ canonical: languages[locale], languages })
    }
  })

  it('has the English address in every language, where its words are a publisher’s', async () => {
    request.locale = 'pt-BR'
    const app = { ...NEWS, canonical: '/apps/com.rileytestut.Delta' }

    expect((await pageMetadata(app)).alternates).toEqual({ canonical: '/apps/com.rileytestut.Delta' })
    expect((await pageMetadata(app)).openGraph).toMatchObject({
      // Its own: Facebook takes the title, the text and the picture from there, and not from the page it was given.
      url: '/pt-BR/apps/com.rileytestut.Delta',
      images: [{ url: '/pt-BR/apps/com.rileytestut.Delta/opengraph-image' }]
    })
  })

  it('takes the marks that turn text around out of a title', async () => {
    const metadata = await pageMetadata({ ...NEWS, title: '\u200F\u202Eexe.app\u202C  \u2067Delta\u2069' })

    expect(metadata.title).toBe('exe.app Delta')
    expect(metadata.openGraph?.title).toBe('exe.app Delta')
  })

  it('keeps a description to what a result has room for', async () => {
    const metadata = await pageMetadata({ ...NEWS, description: `First line.\n\n${'More of it. '.repeat(900)}` })

    expect(metadata.description).toMatch(/^First line\. More/)
    expect(metadata.description?.length).toBeLessThanOrEqual(301)
    expect(metadata.openGraph?.description).toBe(metadata.description)
  })

  it('says that a page is for adults, by the mark Google reads', async () => {
    expect((await pageMetadata({ ...NEWS, isMature: true })).other).toEqual({ rating: 'adult' })
    expect(await pageMetadata({ ...NEWS, isMature: false })).not.toHaveProperty('other')
  })

  it('keeps out what a search engine should not file, with no address to stand for them', async () => {
    const metadata = await pageMetadata({ ...NEWS, isLeftOut: true })

    expect(metadata.robots).toEqual({ index: false, follow: true })
    expect(metadata).not.toHaveProperty('alternates')
  })
})
