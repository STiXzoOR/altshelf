import { describe, expect, it } from 'vitest'
import { pageMetadata } from '@/modules/storefront/metadata'

describe('what a page tells a link preview', () => {
  const page = () => pageMetadata({ title: 'News', description: 'What is new.', canonical: '/news' })

  it('is its words, its address, its site and a picture of its own', async () => {
    expect((await page()).openGraph).toEqual({
      type: 'website',
      siteName: 'AltShelf',
      title: 'News',
      description: 'What is new.',
      url: '/news',
      images: [{ url: '/news/opengraph-image', width: 1200, height: 630, type: 'image/png', alt: 'News: What is new.' }]
    })
  })

  it('asks for the large picture', async () => {
    expect((await page()).twitter).toEqual({ card: 'summary_large_image' })
  })
})
