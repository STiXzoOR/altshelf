import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ReportLink } from '@/components/storefront/report-link'
import { SectionHeader } from '@/components/storefront/section-header'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'
import { Text } from '@/components/storefront/text'
import { repository } from '@/data/repository'
import { AppList } from '@/modules/storefront/app-list'
import { StorefrontChrome } from '@/modules/storefront/chrome'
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
  const t = await getTranslations('source')

  return pageMetadata({
    title: source.name,
    description: source.subtitle ?? source.description ?? t('metaSource', { name: source.name }),
    canonical: `/sources/${source.slug}`
  })
}

export default async function SourcePage(props: PageProps<'/[locale]/sources/[slug]'>) {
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
  const notices = source.trust === 'unverified' ? ['unverified', ...source.flags] : source.flags
  const t = await getTranslations('source')
  const words = await getTranslations('notices')

  /** The flags in the `notices` namespace's words, keyed by the flag `CONTEXT.md` fixes. */
  const flagKeys: Record<string, string> = {
    nsfw: 'flagNsfw',
    tweaked: 'flagTweaked',
    jailbreak: 'flagJailbreak'
  }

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
                ? words('unverified')
                : words('flagged', { label: words(flagKeys[notice] ?? notice) })}
            </p>
          </NoticeGate>
        ))}

        <div className='flex flex-wrap items-center gap-3'>
          <InstallActions
            feedUrl={source.feedUrl}
            label={t('addToClient')}
            title={t('addToClientTitle', { name: source.name })}
          />
          <SourceUrlChip
            label={t('feedLabel')}
            url={source.feedUrl}
            copyLabel={t('copyAddress')}
            copiedLabel={t('copied')}
          />
        </div>

        {source.description === undefined ? null : (
          <Text clamp={5} moreLabel={t('more')}>
            {source.description}
          </Text>
        )}

        <section>
          <SectionHeader title={t('allApps')} href={`/sources/${source.slug}/apps`} linkLabel={t('seeAll')} level={2} />
          <AppList
            label={t('allApps')}
            listings={listings.slice(0, 10)}
            hrefFor={(bundleId) => `/sources/${source.slug}/apps/${encodeURIComponent(bundleId)}`}
          />
        </section>

        <ReportLink href={reportHref(source.slug, source.feedUrl)} label={t('report')} />
      </div>
    </StorefrontChrome>
  )
}
