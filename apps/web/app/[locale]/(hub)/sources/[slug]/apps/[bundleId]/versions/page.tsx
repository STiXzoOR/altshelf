import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { SectionHeader } from '@/components/storefront/section-header'
import { repository } from '@/data/repository'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'
import { VersionList } from '@/modules/storefront/version-list'

const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(
  props: PageProps<'/[locale]/sources/[slug]/apps/[bundleId]/versions'>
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
  const t = await getTranslations('source')

  return pageMetadata({
    title: t('metaVersionsTitle', { app: detail.listing.app.name }),
    description: t('metaVersions', { app: detail.listing.app.name, name: source.name }),
    canonical: `/sources/${source.slug}/apps/${params.bundleId}/versions`
  })
}

export default async function VersionsPage(props: PageProps<'/[locale]/sources/[slug]/apps/[bundleId]/versions'>) {
  const params = await props.params
  const catalog = repository()
  const bundleId = idOf(params.bundleId)
  const [source, detail] = await Promise.all([catalog.source(params.slug), catalog.app(params.slug, bundleId)])
  if (source === null || detail === null) {
    notFound()
  }

  const versions = await catalog.versions(source.slug, bundleId)
  const t = await getTranslations('source')

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='apps'
      navTitle={t('versionHistory')}
      backHref={`/sources/${source.slug}/apps/${params.bundleId}`}
      hero={
        <div className='mx-auto max-w-7xl px-4 pt-4 lg:px-10 lg:pt-10'>
          <SectionHeader title={t('versionHistory')} level={1} />
          <p className='text-muted-foreground'>{detail.listing.app.name}</p>
        </div>
      }
    >
      <div className='mx-auto max-w-7xl px-4 pb-12 lg:px-10'>
        <VersionList versions={versions} />
      </div>
    </StorefrontChrome>
  )
}
