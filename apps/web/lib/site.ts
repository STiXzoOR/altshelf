/**
 * Where this deployment lives.
 *
 * `NEXT_PUBLIC_SITE_URL` for a preview, which needs its own absolute URLs in a sitemap and a link preview, and
 * `altshelf.app` for production. Read at module load rather than per call: it is a deploy-time constant, and a
 * page that read it per request would be a page that reads the environment on the hot path.
 */
const SITE_URL = (process.env['NEXT_PUBLIC_SITE_URL'] ?? 'https://altshelf.app').replace(/\/+$/, '')

/** An absolute URL for a path the site serves. The root is the bare origin, without a trailing slash. */
export const siteUrl = (path: string): string => (path === '/' ? SITE_URL : `${SITE_URL}${path}`)
