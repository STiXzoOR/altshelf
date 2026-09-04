import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { SectionHeader } from '@/components/storefront/section-header'
import { repository } from '@/data/repository'
import { AppList } from '@/modules/storefront/app-list'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

export async function generateMetadata(props: PageProps<'/[locale]/sources/[slug]/apps'>): Promise<Metadata> {
  const params = await props.params
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }
  const nav = await getTranslations('hub')
  const t = await getTranslations('source')

  return pageMetadata({
    title: nav('apps'),
    description: t('metaApps', { name: source.name }),
    canonical: `/sources/${source.slug}/apps`
  })
}

export default async function AppsPage(props: PageProps<'/[locale]/sources/[slug]/apps'>) {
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

  const listings = await catalog.listings(source.slug)
  const nav = await getTranslations('hub')

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='apps'
      navTitle={nav('apps')}
      backHref={`/sources/${source.slug}`}
      hero={
        <div className='mx-auto max-w-7xl px-4 pt-4 lg:px-10 lg:pt-10'>
          <SectionHeader title={nav('apps')} level={1} />
        </div>
      }
    >
      <div className='mx-auto max-w-7xl px-4 pb-12 lg:px-10'>
        <AppList
          label={nav('apps')}
          listings={listings}
          hrefFor={(bundleId) => `/sources/${source.slug}/apps/${encodeURIComponent(bundleId)}`}
        />
      </div>
    </StorefrontChrome>
  )
}
