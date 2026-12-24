import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { repository } from '@/data/repository'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { sourceTrail } from '@/modules/seo/trails'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'
import { NewsList } from '@/modules/storefront/news-list'
import { shelfOf } from '@/modules/storefront/source-shelf'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/sources/[slug]/news'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }
  const t = await getTranslations('source')

  return pageMetadata({
    title: t('metaNewsTitle', { name: source.name }),
    description: t('metaNews', { name: source.name }),
    canonical: `/sources/${source.slug}/news`,
    isMature: source.sensitive
  })
}

/** One source's announcements : the way back to the source, the title with its line, then a card for each. */
export default async function NewsPage(props: PageProps<'/[locale]/[store]/sources/[slug]/news'>) {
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
  const [items, shelf, now] = await Promise.all([catalog.news(source.slug), shelfOf(source, store), catalog.instant()])
  const nav = await getTranslations('hub')
  const t = await getTranslations('source')

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={shelf.count}
      section='news'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={nav('news')}
            lede={t('newsLede', { name: source.name })}
            back={{ href: `/sources/${source.slug}`, label: t('back') }}
          />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        <NewsList items={items} listings={shelf.listings} source={source} now={now} />
      </div>
      <JsonLd
        data={[
          breadcrumbs(params.locale, [
            ...(await sourceTrail(source)),
            { name: nav('news'), path: `/sources/${source.slug}/news` }
          ])
        ]}
      />
    </StorefrontChrome>
  )
}
