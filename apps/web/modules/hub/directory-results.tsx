import { getTranslations } from 'next-intl/server'
import { createSearchParamsCache } from 'nuqs/server'
import type { Flag } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { Pagination } from '@/components/storefront/pagination'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { DIRECTORY_PAGE_SIZE } from '@/data/hub-types'
import { DirectoryFilter } from '@/modules/hub/directory-filter'
import { directoryParsers, type TrustFilter } from '@/modules/hub/directory-params'

const params = createSearchParamsCache(directoryParsers)

export interface DirectoryResultsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/** The address of one page of the directory, with nothing at its default in it. */
function directoryHref(trust: TrustFilter, page: number): string {
  const query = new URLSearchParams()
  if (trust !== 'all') {
    query.set('trust', trust)
  }
  if (page > 1) {
    query.set('page', String(page))
  }
  const search = query.toString()

  return search === '' ? '/sources' : `/sources?${search}`
}

/**
 * The directory as Top Charts (§19.7): the filter, the count, a ranked grid of chart cards, the pages.
 *
 * Its own component inside `<Suspense>` because reading `searchParams` anywhere above it would stop the whole
 * route prerendering (§7.2): the title is the static shell, and this streams in under it. A blocked source never
 * reaches it, because the seam it reads through filters them — the rule lives in `packages/db` rather than here,
 * so a second page cannot forget it.
 */
export async function DirectoryResults(props: DirectoryResultsProps) {
  const state = params.parse(await props.searchParams)
  const page = Math.max(1, state.page)
  const directory = await hub().directory({ ...(state.trust === 'all' ? {} : { trust: state.trust }), page })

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

  const pages = Math.max(1, Math.ceil(directory.total / DIRECTORY_PAGE_SIZE))
  const first = (page - 1) * DIRECTORY_PAGE_SIZE

  return (
    <>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <DirectoryFilter value={state.trust} className='sm:w-auto' />
        <p data-slot='directory-count' className='text-sm text-muted-foreground tabular-nums'>
          {t('sourcesCount', { count: directory.total })}
        </p>
      </div>

      {directory.sources.length === 0 ? (
        <EmptyState title={t('sourcesEmptyTitle')} body={t('sourcesEmptyBody')} />
      ) : (
        <div
          data-slot='directory-grid'
          className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5'
        >
          {directory.sources.map((source, index) => (
            <SourceCard
              key={source.slug}
              source={source}
              href={`/sources/${source.slug}`}
              rank={first + index + 1}
              appCountLabel={words('appCount', { count: source.appCount })}
              trustLabels={trustLabels}
              healthLabels={healthLabels}
              flagLabels={flagLabels}
              actionLabel={t('view')}
            />
          ))}
        </div>
      )}

      <Pagination
        label={t('pages')}
        page={page}
        total={pages}
        hrefFor={(target) => directoryHref(state.trust, target)}
        previousLabel={t('previous')}
        nextLabel={t('next')}
        countLabel={t('pageOf', { page, total: pages })}
      />

      <p className='text-sm text-muted-foreground'>{words('footerNote')}</p>
    </>
  )
}
