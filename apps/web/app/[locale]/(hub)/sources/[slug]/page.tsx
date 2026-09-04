import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ReportLink } from '@/components/storefront/report-link'
import { SectionHeader } from '@/components/storefront/section-header'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'
import { Text } from '@/components/storefront/text'
import { repository } from '@/data/repository'
import { AppList } from '@/modules/storefront/app-list'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { FLAG_LABELS, STOREFRONT } from '@/modules/storefront/copy'
import { InstallActions } from '@/modules/storefront/install-actions'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'
import { SourceHeader } from '@/modules/storefront/source-header'

/**
 * One source's storefront. ADR 0004: every source page is the storefront.
 *
 * No `generateStaticParams`, per §7.2: the catalogue is a few hundred sources and tens of thousands of app pages,
 * and enumerating them would make every deploy reach the database before anything could serve. The page renders on
 * first request and is cached under `source:<slug>`.
 */
export async function generateMetadata(props: PageProps<'/[locale]/sources/[slug]'>): Promise<Metadata> {
  const params = await props.params
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }

  return pageMetadata({
    title: source.name,
    description: source.subtitle ?? source.description ?? `Apps published by ${source.name}.`,
    canonical: `/sources/${source.slug}`
  })
}

export default async function SourcePage(props: PageProps<'/[locale]/sources/[slug]'>) {
  const params = await props.params
  const catalog = repository()
  const source = await catalog.source(params.slug)
  if (source === null) {
    notFound()
  }

  const listings = await catalog.listings(source.slug)
  const notices = source.trust === 'unverified' ? ['unverified', ...source.flags] : source.flags

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='home'
      navTitle={source.name}
      hero={<SourceHeader source={source} />}
    >
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-12 lg:px-10'>
        {notices.map((notice) => (
          <NoticeGate key={notice} notice={notice}>
            <p>
              {notice === 'unverified'
                ? 'Nobody has reviewed who publishes this source.'
                : `This source is labelled ${FLAG_LABELS[notice as keyof typeof FLAG_LABELS]}.`}
            </p>
          </NoticeGate>
        ))}

        <div className='flex flex-wrap items-center gap-3'>
          <InstallActions
            feedUrl={source.feedUrl}
            label={STOREFRONT.addToClient}
            title={`${STOREFRONT.addToClient} — ${source.name}`}
          />
          <SourceUrlChip
            label={STOREFRONT.feedLabel}
            url={source.feedUrl}
            copyLabel={STOREFRONT.copyAddress}
            copiedLabel={STOREFRONT.copied}
          />
        </div>

        {source.description === undefined ? null : (
          <Text clamp={5} moreLabel='More'>
            {source.description}
          </Text>
        )}

        <section>
          <SectionHeader
            title={STOREFRONT.allApps}
            href={`/sources/${source.slug}/apps`}
            linkLabel={STOREFRONT.seeAll}
            level={2}
          />
          <AppList
            label={STOREFRONT.allApps}
            listings={listings.slice(0, 10)}
            hrefFor={(bundleId) => `/sources/${source.slug}/apps/${encodeURIComponent(bundleId)}`}
          />
        </section>

        <ReportLink href={reportHref(source.slug, source.feedUrl)} label={STOREFRONT.report} />
      </div>
    </StorefrontChrome>
  )
}
