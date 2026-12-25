import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { repository } from '@/data/repository'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { sourceAppTrail } from '@/modules/seo/trails'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { appTarget } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'
import { shelfOf } from '@/modules/storefront/source-shelf'
import { VersionList } from '@/modules/storefront/version-list'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(
  props: PageProps<'/[locale]/[store]/sources/[slug]/apps/[bundleId]/versions'>
): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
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
    title: t('metaSourceVersionsTitle', { app: detail.listing.app.name, name: source.name }),
    description: t('metaVersions', { app: detail.listing.app.name, name: source.name }),
    canonical: `/sources/${source.slug}/apps/${encodeURIComponent(detail.listing.app.bundleId)}/versions`,
    isMature: source.sensitive || detail.listing.app.sensitive
  })
}

/** Every version one source has offered for one app, under the title and the lockup that leads back (§19.7). */
export default async function VersionsPage(
  props: PageProps<'/[locale]/[store]/sources/[slug]/apps/[bundleId]/versions'>
) {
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

  const [versions, shelf] = await Promise.all([
    catalog.versions(source.slug, bundleId),
    shelfOf(source, storeOf(params.store))
  ])
  const t = await getTranslations('source')
  const labels = await getTranslations('labels')
  const back = await getTranslations('app')
  const notices = await getTranslations('notices')
  const href = `/sources/${source.slug}/apps/${params.bundleId}`

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={shelf.count}
      section='apps'
      hero={
        <div className={cn('mx-auto flex max-w-(--measure) flex-col gap-4', PAGE_TITLE_INSET)}>
          <PageTitle title={t('versionHistory')} eyebrow={source.name} back={{ href, label: back('back') }} />
          <Lockup
            size={64}
            listing={detail.listing}
            action={<GetButton target={appTarget(detail.listing, source.slug)} label={t('get')} />}
            labelWords={labelWordsOf(labels)}
            href={href}
            revealLabel={notices('reveal')}
            className='lg:max-w-md'
          />
        </div>
      }
    >
      <div className='mx-auto flex max-w-(--measure) flex-col gap-6 px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        <VersionList versions={versions} />
      </div>
      <JsonLd
        data={[
          breadcrumbs(params.locale, [
            ...(await sourceAppTrail(source, detail.listing.app.name, href)),
            { name: t('versionHistory'), path: `${href}/versions` }
          ])
        ]}
      />
    </StorefrontChrome>
  )
}
