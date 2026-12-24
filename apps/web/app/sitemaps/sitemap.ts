import type { MetadataRoute } from 'next'
import { hub } from '@/data/hub'
import type { Change } from '@/data/hub-types'
import { OFFERED_LOCALES } from '@/i18n/offered'
import { localePath } from '@/i18n/paths'
import { siteUrl } from '@/lib/site'
import { categoryHref, listedCategories } from '@/modules/hub/categories'
import { storyHref } from '@/modules/hub/news-view'
import { CATALOGUE_LIST, EMULATORS_HREF, GAMES_HREF, SEARCH_HREF } from '@/modules/shell/tabs'

/**
 * Every page worth finding, in as many files as it takes. `app/sitemap.xml/route.ts` is the index of them, and a
 * rewrite gives each an address at the root (`lib/store-routes.ts`).
 *
 * Google reads fifty thousand addresses from one file, and ignores how important or how often changed a page says it is,
 * so neither is here. It believes a date that is always right, so one that is not known is left out.
 *
 * The files are made with the build, from the snapshot the deployment carries, and each reads its own part of it: the
 * whole is read once.
 */
const FILE_LIMIT = 40_000

const PAGES = 'pages'
const APPS = 'apps-'

/** The site's own pages. `sitemap.test.ts` finds one that is missing. */
const OWN = [
  '/',
  '/apps',
  GAMES_HREF,
  `${GAMES_HREF}/sources`,
  EMULATORS_HREF,
  CATALOGUE_LIST.path,
  '/sources',
  SEARCH_HREF,
  '/news',
  '/guide',
  '/about',
  '/status'
]

/** An app has an address in every language there is a whole catalogue for. */
const appsPerFile = (): number => Math.floor(FILE_LIMIT / OFFERED_LOCALES.length)

const addressIn = (locale: string, path: string): string => siteUrl(localePath(locale, path === '/' ? '' : path) || '/')

function entries(path: string, changed?: string): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(OFFERED_LOCALES.map((locale) => [locale, addressIn(locale, path)]))

  return OFFERED_LOCALES.map((locale) => ({
    url: addressIn(locale, path),
    ...(changed === undefined ? {} : { lastModified: changed }),
    ...(OFFERED_LOCALES.length === 1 ? {} : { alternates: { languages } })
  }))
}

const entriesUnder = (folder: string, changes: readonly Change[]): MetadataRoute.Sitemap =>
  changes.flatMap((change) => entries(`${folder}/${encodeURIComponent(change.id)}`, change.changed))

interface SitemapFile {
  id: string
}

interface SitemapProps {
  id: Promise<string>
}

export async function generateSitemaps(): Promise<SitemapFile[]> {
  // A sitemap that throws is one no crawler gets, and the site's own pages need no catalogue.
  const apps = await hub()
    .stats()
    .then((stats) => stats.apps)
    .catch(() => 0)
  const files = Math.ceil(apps / appsPerFile())

  return [{ id: PAGES }, ...Array.from({ length: files }, (_, index) => ({ id: `${APPS}${index + 1}` }))]
}

async function pages(): Promise<MetadataRoute.Sitemap> {
  const own = OWN.flatMap((path) => entries(path))
  try {
    const [categories, sources, sourceNews, stories] = await Promise.all([
      hub().categories('all'),
      hub().sourceChanges(),
      hub().sourceNewsChanges(),
      hub().storyChanges()
    ])

    return [
      ...own,
      ...listedCategories(categories).flatMap((category) => entries(categoryHref(category))),
      ...entriesUnder('/sources', sources),
      ...sourceNews.flatMap((source) => entries(`/sources/${encodeURIComponent(source.id)}/news`, source.changed)),
      ...stories.flatMap((story) => entries(storyHref(story.slug, story.id), story.changed))
    ]
  } catch {
    return own
  }
}

export default async function sitemap(props: SitemapProps): Promise<MetadataRoute.Sitemap> {
  const id = await props.id
  if (id === PAGES) {
    return pages()
  }
  const limit = appsPerFile()
  const part = Number(id.slice(APPS.length)) - 1

  return entriesUnder('/apps', await hub().appChanges({ limit, offset: part * limit }))
}
