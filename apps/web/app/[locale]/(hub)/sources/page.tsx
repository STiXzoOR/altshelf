import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Flag } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { SectionHeader } from '@/components/storefront/section-header'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

export async function generateMetadata(props: PageProps<'/[locale]/sources'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('sourcesTitle'), description: t('sourcesLede'), canonical: '/sources' })
}

/**
 * Every source the hub indexes.
 *
 * A blocked source never reaches this page, because the seam it reads through filters them — the rule lives in
 * `packages/db` rather than here, so a second page cannot forget it.
 */
export default async function Directory(props: PageProps<'/[locale]/sources'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const page = await hub().directory({ page: 1 })
  const t = await getTranslations('hub')
  const words = await getTranslations('source')
  const notices = await getTranslations('notices')

  const trustLabels: TrustLabels = {
    official: words('trustOfficial'),
    developer: words('trustDeveloper'),
    community: words('trustCommunity'),
    unverified: words('trustUnverified')
  }
  const healthLabels: HealthLabels = {
    healthy: words('healthHealthy'),
    degraded: words('healthDegraded'),
    unreachable: words('healthUnreachable')
  }
  const flagLabels: Record<Flag, string> = {
    nsfw: notices('flagNsfw'),
    tweaked: notices('flagTweaked'),
    jailbreak: notices('flagJailbreak')
  }

  return (
    <HubChrome section='sources'>
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:px-10 lg:py-10'>
        <header>
          <SectionHeader title={t('sourcesTitle')} level={1} />
          <p className='text-muted-foreground'>{t('sourcesLede')}</p>
        </header>

        {page.sources.length === 0 ? (
          <EmptyState title={t('sourcesEmptyTitle')} body={t('sourcesEmptyBody')} />
        ) : (
          <div className='grid gap-3 lg:grid-cols-2'>
            {page.sources.map((source) => (
              <SourceCard
                key={source.slug}
                source={source}
                href={`/sources/${source.slug}`}
                appCountLabel={words('appCount', { count: source.appCount })}
                trustLabels={trustLabels}
                healthLabels={healthLabels}
                flagLabels={flagLabels}
              />
            ))}
          </div>
        )}

        <p className='text-sm text-muted-foreground'>{words('footerNote')}</p>
      </div>
    </HubChrome>
  )
}
