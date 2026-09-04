import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { repository } from '@/data/repository'
import { AppDetailView } from '@/modules/storefront/app-detail'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(
  props: PageProps<'/[locale]/sources/[slug]/apps/[bundleId]'>
): Promise<Metadata> {
  const params = await props.params
  const catalog = repository()
  const [source, detail] = await Promise.all([
    catalog.source(params.slug),
    catalog.app(params.slug, idOf(params.bundleId))
  ])
  if (source === null || detail === null) {
    return {}
  }

  return pageMetadata({
    title: detail.listing.app.name,
    description:
      detail.listing.app.subtitle ?? detail.description ?? `${detail.listing.app.name}, from ${source.name}.`,
    canonical: `/sources/${source.slug}/apps/${params.bundleId}`
  })
}

export default async function AppPage(props: PageProps<'/[locale]/sources/[slug]/apps/[bundleId]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const catalog = repository()
  const bundleId = idOf(params.bundleId)
  const [source, detail] = await Promise.all([catalog.source(params.slug), catalog.app(params.slug, bundleId)])
  if (source === null || detail === null) {
    notFound()
  }

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='apps'
      navTitle={detail.listing.app.name}
      backHref={`/sources/${source.slug}/apps`}
      hero={<div className='pt-4 lg:pt-10' />}
    >
      <AppDetailView
        detail={detail}
        source={source}
        versionsHref={`/sources/${source.slug}/apps/${params.bundleId}/versions`}
      />
    </StorefrontChrome>
  )
}
