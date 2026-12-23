import { describe, expect, it } from 'vitest'
import { shareImage } from '@/modules/hub/og-address'

const PAGE = { title: 'Delta', description: 'Classic games, one app' }

describe('the address of a page’s share image', () => {
  it('is the page’s own with the image’s name after it, so the store is nowhere in it', () => {
    expect(shareImage({ ...PAGE, path: '/apps/com.rileytestut.Delta', locale: 'en-GB' }).url).toBe(
      '/apps/com.rileytestut.Delta/opengraph-image'
    )
    expect(shareImage({ ...PAGE, path: '/', locale: 'en-GB' }).url).toBe('/opengraph-image')
  })

  it('carries the language of the page it belongs to', () => {
    expect(shareImage({ ...PAGE, path: '/news', locale: 'de' }).url).toBe('/de/news/opengraph-image')
    expect(shareImage({ ...PAGE, path: '/', locale: 'de' }).url).toBe('/de/opengraph-image')
  })

  it('comes with its size, its type and words for whoever cannot see it', () => {
    expect(shareImage({ ...PAGE, path: '/apps/x', locale: 'en-GB' })).toMatchObject({
      width: 1200,
      height: 630,
      type: 'image/png',
      alt: 'Delta: Classic games, one app'
    })
  })

  it('has no invisible character in the words, which would turn the ones after them around', () => {
    const image = shareImage({ title: 'Safe \u202Egnp.exe', description: 'One\u200B line', path: '/', locale: 'en-GB' })

    expect(image.alt).toBe('Safe gnp.exe: One line')
  })

  it('keeps the words to a length somebody would listen to', () => {
    const image = shareImage({ title: 'Delta', description: 'word '.repeat(200), path: '/', locale: 'en-GB' })

    expect(image.alt.length).toBeLessThanOrEqual(201)
    expect(image.alt).toMatch(/word…$/)
  })
})
