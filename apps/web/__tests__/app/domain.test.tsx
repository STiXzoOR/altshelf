import { describe, expect, it } from 'vitest'
import * as home from '@/app/[locale]/[store]/(hub)/page'
import { metadata } from '@/app/[locale]/layout'

/**
 * Every page says that its address is on altshelf.app.
 *
 * A page names its own path, and Next completes it from `metadataBase`. Without one the canonical link went out as
 * `/apps`, which means "wherever you found me": a copy of the site at another address vouched for itself. Next's own
 * guess for share images comes from Vercel's variables, which a build in Actions does not have.
 */
describe("the site's address", () => {
  it('completes every canonical, link preview and share image', () => {
    expect(String(metadata.metadataBase)).toBe('https://altshelf.app/')
  })

  it('is what the home page calls itself, and where its picture is', async () => {
    const props = { params: Promise.resolve({ locale: 'en-GB', store: 'all' }), searchParams: Promise.resolve({}) }

    expect(await home.generateMetadata(props)).toMatchObject({
      alternates: { canonical: '/' },
      openGraph: { url: '/', images: [{ url: '/opengraph-image' }] }
    })
  })
})
