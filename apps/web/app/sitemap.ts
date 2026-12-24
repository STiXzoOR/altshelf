import type { MetadataRoute } from 'next'
import { hub } from '@/data/hub'
import { routing } from '@/i18n/routing'
import { siteUrl } from '@/lib/site'

/**
 * Every page worth finding.
 *
 * The hub's own pages are listed unconditionally; the catalogue's are read through the seam and skipped if it
 * cannot answer. A sitemap that throws is a sitemap no crawler gets, and the pages that do not need a
 * database are still worth serving when one is down.
 *
 * §18.5: one alternate per locale, with the default locale's URL unprefixed, because its prefix is hidden.
 *
 * No `revalidate`: `cacheComponents` rejects the segment config outright, and it would be a second answer anyway
 * — the reads underneath are `use cache` with a life of hours and a `catalog` tag, so a run that indexes a new
 * app puts it in the sitemap rather than leaving it for the clock.
 */
/** How many catalogue entries one file lists. Beyond fifty thousand a sitemap has to be split, which is §16's. */
const LIMIT = 5000

function alternatesFor(path: string): Record<string, string> {
  return Object.fromEntries(
    routing.locales.map((locale) => [
      locale,
      locale === routing.defaultLocale ? siteUrl(path) : siteUrl(`/${locale}${path === '/' ? '' : path}`)
    ])
  )
}

const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
  url: siteUrl(path),
  priority,
  alternates: { languages: alternatesFor(path) }
})

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const own = [
    entry('/', 1),
    entry('/apps', 0.9),
    entry('/games', 0.9),
    entry('/games/sources', 0.7),
    entry('/games/emulators', 0.7),
    entry('/catalogue', 0.7),
    entry('/sources', 0.9),
    entry('/news', 0.7),
    entry('/guide', 0.7),
    entry('/about', 0.5),
    entry('/status', 0.4)
  ]

  try {
    const catalogue = hub()
    const [directory, bundleIds] = await Promise.all([
      catalogue.directory({ page: 1 }, 'all'),
      catalogue.bundleIds(LIMIT)
    ])

    const sources = directory.sources.map((source) => entry(`/sources/${source.slug}`, 0.8))
    const apps = bundleIds.map((bundleId) => entry(`/apps/${encodeURIComponent(bundleId)}`, 0.6))

    return [...own, ...sources, ...apps].slice(0, LIMIT)
  } catch {
    return own
  }
}
