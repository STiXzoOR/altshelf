import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

/**
 * What a crawler may read.
 *
 * The pages, all of them: the catalogue is the point and every page is meant to be findable. Not the API — it
 * answers the same facts as JSON, and a crawler indexing both spends a budget twice for one set of content.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/api/' }],
    sitemap: siteUrl('/sitemap.xml')
  }
}
