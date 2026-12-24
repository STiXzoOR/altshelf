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
import { SwitchNews } from '@/modules/shell/store-news'
import { StorePill } from '@/modules/shell/store-pill'
import { AppList } from '@/modules/storefront/app-list'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'
import { emptyWords, leftOutOf, shelfOf, UnknownKindLine } from '@/modules/storefront/source-shelf'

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
    isLeftOut: queryIn(await props.searchParams) !== ''
  })
}

/**
 * Every app one source carries (§19.7): the way back to the source, its name over the title, then the lockup grid,
 * narrowed in place by `?q=` with no request. The rows are in the HTML; the query only decides which of them a reader
 * sees. The field for it is the sidebar's, so a phone has none.
 */
export default async function AppsPage(props: PageProps<'/[locale]/[store]/sources/[slug]/apps'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const source = await repository().source(params.slug)
  if (source === null) {
    notFound()
  }

  const store = storeOf(params.store)
  const shelf = await shelfOf(source, store)
  const nav = await getTranslations('hub')
  const t = await getTranslations('source')
  const leftOut = await leftOutOf(source, shelf, store)
  const href = `/sources/${source.slug}/apps`

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={shelf.count}
      section='apps'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={nav('apps')}
            eyebrow={source.name}
            back={{ href: `/sources/${source.slug}`, label: t('back') }}
            accessory={<StorePill known={store} />}
          />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        {shelf.isUnknown ? (
          <div className='mb-4'>
            <UnknownKindLine line={t('appsUnknownKind', { count: shelf.listings.length })} />
          </div>
        ) : null}
        <section data-slot='source-apps' aria-label={nav('apps')} tabIndex={-1} className='scroll-mt-24 outline-none'>
          <AppList
            label={nav('apps')}
            listings={shelf.listings}
            leftOut={leftOut}
            empty={await emptyWords(source, shelf, store)}
            hrefBase={href}
            sourceSlug={source.slug}
          />
        </section>
        <SwitchNews words={[t('appCount', { count: shelf.count }), leftOut?.line].filter(Boolean).join('. ')} />
      </div>
      <JsonLd
        data={[
          collection(params.locale, {
            path: href,
            name: t('metaAppsTitle', { name: source.name }),
            description: t('metaApps', { name: source.name }),
            items: appLinks(shelf.listings, href)
          }),
          breadcrumbs(params.locale, [...(await sourceTrail(source)), { name: nav('apps'), path: href }])
        ]}
      />
    </StorefrontChrome>
  )
}
