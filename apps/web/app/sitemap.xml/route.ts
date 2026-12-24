/**
 * The address of the sitemap, which robots.txt and every search engine have had since the first one: the index of the
 * files `app/sitemaps/sitemap.ts` makes. Next makes the files and no index, and would keep this address for them if they
 * were beside it.
 */
import { generateSitemaps } from '@/app/sitemaps/sitemap'
import { siteUrl } from '@/lib/site'

/** Made with the build, like the files. */
export const dynamic = 'force-static'

export async function GET(): Promise<Response> {
  const files = await generateSitemaps()
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...files.map((file) => `<sitemap><loc>${siteUrl(`/sitemap-${file.id}.xml`)}</loc></sitemap>`),
    '</sitemapindex>'
  ].join('\n')

  return new Response(xml, { headers: { 'content-type': 'application/xml' } })
}
