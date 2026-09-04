import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Flag } from '@altshelf/constants/catalog'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { EmptyState } from '@/components/storefront/empty-state'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { SectionHeader } from '@/components/storefront/section-header'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { Link } from '@/i18n/navigation'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

export async function generateMetadata(props: PageProps<'/[locale]/sources'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('sourcesTitle'), description: t('sourcesLede'), canonical: '/sources' })
}

/**
 * The cards, which are the only part of this page that needs the catalogue.
 *
 * Its own component inside `<Suspense>` so the page is a static shell that streams its data (§7.2). Reading the
 * catalogue above the boundary makes the whole route build-time work, and a build has no database.
 *
 * A blocked source never reaches it, because the seam it reads through filters them — the rule lives in
 * `packages/db` rather than here, so a second page cannot forget it.
 */
async function Sources() {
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
    <>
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
    </>
  )
}

/** What the shell shows while the directory is on its way. */
function SourcesSkeleton() {
  return (
    <div data-slot='sources-skeleton' className='grid gap-3 lg:grid-cols-2'>
      {[0, 1, 2, 3].map((row) => (
        <Skeleton key={row} className='h-20 w-full rounded-2xl' />
      ))}
    </div>
  )
}

export default async function Directory(props: PageProps<'/[locale]/sources'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome section='sources'>
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:px-10 lg:py-10'>
        <header className='flex flex-col gap-2'>
          <SectionHeader title={t('sourcesTitle')} level={1} />
          <p className='text-muted-foreground'>{t('sourcesLede')}</p>
          <Link href='/submit' className='self-start text-sm font-medium text-primary hover:underline'>
            {t('submitLink')}
          </Link>
        </header>

        <Suspense fallback={<SourcesSkeleton />}>
          <Sources />
        </Suspense>
      </div>
    </HubChrome>
  )
}
