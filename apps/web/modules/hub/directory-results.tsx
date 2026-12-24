import { getTranslations } from 'next-intl/server'
import { ArrowRight01Icon, PlusSignCircleIcon } from '@hugeicons/core-free-icons'
import { createLoader, createSearchParamsCache } from 'nuqs/server'
import type { Flag } from '@altshelf/constants/catalog'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@altshelf/ui/components/item'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { IntentLink } from '@/components/storefront/intent-link'
import { Pagination } from '@/components/storefront/pagination'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { DIRECTORY_PAGE_SIZE } from '@/data/hub-types'
import { DirectoryFilter } from '@/modules/hub/directory-filter'
import { directoryParsers, type TrustFilter } from '@/modules/hub/directory-params'
import { collection } from '@/modules/seo/structured-data'
import type { StoreFilter } from '@/modules/shell/preferences'

const params = createSearchParamsCache(directoryParsers)
/** The same, for the metadata, which is not in the request's cache. */
const readDirectory = createLoader(directoryParsers)

export interface DirectoryResultsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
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

interface DirectoryPlace {
  page: number
  path: string
}

/**
 * The page of the whole directory an address is, for a search engine: each has other sources. A filtered page has some of
 * the same again, and one past the end has none, so those are the first.
 */
export async function directoryPlace(searchParams: DirectoryResultsProps['searchParams']): Promise<DirectoryPlace> {
  const state = readDirectory(await searchParams)
  const isAPage =
    state.trust === 'all' && state.page > 1 && (await hub().directory({ page: state.page }, 'all')).sources.length > 0
  const page = isAPage ? state.page : 1

  return { page, path: directoryHref('all', page) }
}

/**
 * The directory as Top Charts (§19.7): the filter, the count, a ranked grid of chart cards, the pages.
 *
 * Its own component because the address is what it answers to, awaited by the page rather than streamed behind a
 * boundary: the catalogue is a local file, so there is nothing slow enough to stream around. A blocked source never
 * reaches it, because the seam it reads through filters them — the rule lives in `packages/db` rather than here,
 * so a second page cannot forget it.
 */
export async function DirectoryResults(props: DirectoryResultsProps) {
  const state = params.parse(await props.searchParams)
  const page = Math.max(1, state.page)
  const directory = await hub().directory(
    { ...(state.trust === 'all' ? {} : { trust: state.trust }), page },
    props.store
  )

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
      {/* Top Charts's control row (§20.9), one row at every width as the charts dump has it: the segmented control
          centred over the grid from sm, the count where its category menu's opposite number would sit; on a phone
          and a tablet the control alone, scrolling, because five trust levels do not fit beside a count in 340 or
          beside it in 524. */}
      <div data-slot='directory-toolbar' className='grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]'>
        <div data-slot='directory-filter' className='sm:col-start-2 sm:justify-self-center'>
          <DirectoryFilter value={state.trust} className='sm:w-auto' />
        </div>
        <p
          data-slot='directory-count'
          className='hidden text-sm text-muted-foreground tabular-nums sm:col-start-3 sm:justify-self-end lg:block'
        >
          {t('sourcesCount', { count: directory.total })}
        </p>
      </div>

      {directory.sources.length === 0 ? (
        <EmptyState title={t('sourcesEmptyTitle')} body={t('sourcesEmptyBody')} />
      ) : (
        <div
          data-slot='directory-grid'
          // The charts dump: two 160px columns at 20 on the phone, two 252 at 20 on the tablet, five 200.8 at 24 at
          // 1440; the grid 45 under the control row, which is the page's 24 and this.
          className='mt-5.25 grid grid-cols-2 gap-5 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5'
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

      {/* The way in for a source that is not here yet, where a reader who scrolled the whole directory looking
          for one ends up. The title's pill is the same destination for the reader who already knows. */}
      <Item
        data-slot='submit-source'
        variant='muted'
        render={<IntentLink href='/sources?submit=true' />}
        className='transition-colors hover:bg-muted'
      >
        <ItemMedia variant='icon' className='text-primary'>
          <Icon icon={PlusSignCircleIcon} size={28} strokeWidth={1.5} className='size-7' />
        </ItemMedia>
        <ItemContent>
          <ItemTitle className='text-base'>{t('submitLink')}</ItemTitle>
          <ItemDescription>{t('submitCtaBody')}</ItemDescription>
        </ItemContent>
        <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.5} className='text-muted-foreground' />
      </Item>

      <p className='text-sm text-muted-foreground'>{words('footerNote')}</p>

      <JsonLd
        data={[
          collection({
            path: directoryHref('all', state.trust === 'all' ? page : 1),
            name: t('sourcesTitle'),
            description: t('sourcesLede'),
            items: directory.sources.map((source) => ({ name: source.name, path: `/sources/${source.slug}` }))
          })
        ]}
      />
    </>
  )
}
