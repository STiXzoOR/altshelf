/**
 * The way to an app and to a source, as the pages lead there: the steps after the front, for `breadcrumbs`.
 */
import { getTranslations } from 'next-intl/server'
import type { Listing } from '@altshelf/constants/catalog'
import type { CanonicalApp } from '@/data/hub-types'
import type { SourceDetail } from '@/data/types'
import { categoryHref, categoryKey } from '@/modules/hub/categories'
import type { PageLink } from '@/modules/seo/structured-data'
import { appTab, tabHref } from '@/modules/shell/tabs'

const APPS_HREF = '/apps'

/** Rows as links. `base` is where the apps of the page are: the catalogue's own, or one source's. */
export const appLinks = (listings: readonly Listing[], base = APPS_HREF): PageLink[] =>
  listings.map((listing) => ({ name: listing.app.name, path: `${base}/${encodeURIComponent(listing.app.bundleId)}` }))

/** Through Games for a game, and for anything else through Apps and its category, which Other is not. */
export async function appTrail(app: CanonicalApp, path: string): Promise<PageLink[]> {
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const own = { name: app.listing.app.name, path }
  const tab = appTab(app)
  const start = { name: t(tab), path: tabHref(tab) }
  if (tab === 'games') {
    return [start, own]
  }
  const category = app.category

  return [
    start,
    ...(category === undefined || category === 'other'
      ? []
      : [{ name: words(categoryKey(category)), path: categoryHref(category) }]),
    own
  ]
}

export async function sourceTrail(source: SourceDetail): Promise<PageLink[]> {
  const t = await getTranslations('hub')

  return [
    { name: t('sources'), path: '/sources' },
    { name: source.name, path: `/sources/${source.slug}` }
  ]
}

/** One source's copy of an app, through the list of that source's apps. */
export async function sourceAppTrail(source: SourceDetail, name: string, path: string): Promise<PageLink[]> {
  const t = await getTranslations('hub')

  return [...(await sourceTrail(source)), { name: t('apps'), path: `/sources/${source.slug}/apps` }, { name, path }]
}
