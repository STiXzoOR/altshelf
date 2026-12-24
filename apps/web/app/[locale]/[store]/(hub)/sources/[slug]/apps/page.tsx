import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { repository } from '@/data/repository'
import { queryIn } from '@/modules/hub/browse-title'
import { breadcrumbs, collection } from '@/modules/seo/structured-data'
import { appLinks, sourceTrail } from '@/modules/seo/trails'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { AppList } from '@/modules/storefront/app-list'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

/** The address is the page's state, so it is rendered per query, and the edge keeps each (ADR 0048). */
export const dynamic = 'force-dynamic'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/sources/[slug]/apps'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }
  const t = await getTranslations('source')

  return pageMetadata({
    title: t('metaAppsTitle', { name: source.name }),
    description: t('metaApps', { name: source.name }),
    canonical: `/sources/${source.slug}/apps`,
    isMature: source.sensitive,
    isResults: queryIn(await props.searchParams) !== ''
  })
}

/**
 * Every app one source carries (§19.7): the title with the search field, then the lockup grid, narrowed in place
 * by `?q=` with no request. The rows are in the HTML; the field only decides which of them a reader sees.
 */
export default async function AppsPage(props: PageProps<'/[locale]/[store]/sources/[slug]/apps'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const catalog = repository()
  const source = await catalog.source(params.slug)
  if (source === null) {
    notFound()
  }

  const store = storeOf(params.store)
  const listings = await catalog.listings(source.slug, store)
  const nav = await getTranslations('hub')
  const t = await getTranslations('source')
  const href = `/sources/${source.slug}/apps`

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={store === 'all' ? source.appCount : listings.length}
      section='apps'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={nav('apps')} accessory={<StorePill known={storeOf(params.store)} />} />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        <AppList label={nav('apps')} listings={listings} hrefBase={href} sourceSlug={source.slug} />
      </div>
      <JsonLd
        data={[
          collection({
            path: href,
            name: t('metaAppsTitle', { name: source.name }),
            description: t('metaApps', { name: source.name }),
            items: appLinks(listings, href)
          }),
          breadcrumbs([...(await sourceTrail(source)), { name: nav('apps'), path: href }])
        ]}
      />
    </StorefrontChrome>
  )
}
