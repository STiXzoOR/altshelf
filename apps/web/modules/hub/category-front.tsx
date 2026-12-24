import { getTranslations } from 'next-intl/server'
import type { Flag, Listing } from '@altshelf/constants/catalog'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { HeroCarousel } from '@/components/storefront/hero-carousel'
import { LockupList } from '@/components/storefront/lockup-list'
import { Pagination } from '@/components/storefront/pagination'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import type { CategoryFront } from '@/data/hub-types'
import type { CategorySort } from '@/modules/hub/category-params'
import { CategorySortControl } from '@/modules/hub/category-sort'
import { labelWordsOf } from '@/modules/shell/labels'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** §20.6: chart cards two across below `lg`, four from it and five from `xl`, at 20 and 24 between. */
const CHART_COLUMNS = 'shelf-cols-2 lg:shelf-cols-4 xl:shelf-cols-5'
const CHART_GAP = 'shelf-gap-5 lg:shelf-gap-6'

/**
 * A category (redesign §5): its first featured app as the one hero card over the page wash, then everything in it as one
 * list in the order its reader asks for, and the sources that carry the most of it at the foot.
 *
 * A server component. The control over the list is the one island, and it asks the server for another address.
 */
interface CategoryFrontViewProps {
  front: CategoryFront
  /** The category's name in the reader's words, which is the hero card's eyebrow and what the list is called. */
  title: string
  /** The page of the list the address asks for. */
  listings: readonly Listing[]
  sort: CategorySort
  /** One-based, and how many there are. */
  page: number
  pages: number
}

/** The address of one page of the list, with nothing at its default in it. */
function pageHref(category: string, sort: CategorySort, page: number): string {
  const query = new URLSearchParams()
  if (sort !== 'sources') {
    query.set('sort', sort)
  }
  if (page > 1) {
    query.set('page', String(page))
  }
  const search = query.toString()

  return search === '' ? `/categories/${category}` : `/categories/${category}?${search}`
}

export async function CategoryFrontView(props: CategoryFrontViewProps) {
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const source = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')
  const front = props.front

  const trustLabels: TrustLabels = {
    official: source('trustOfficial'),
    developer: source('trustDeveloper'),
    community: source('trustCommunity'),
    unverified: source('trustUnverified')
  }
  const healthLabels: HealthLabels = {
    healthy: source('healthHealthy'),
    degraded: source('healthDegraded'),
    unreachable: source('healthUnreachable')
  }
  const flagLabels: Record<Flag, string> = {
    nsfw: notices('flagNsfw'),
    tweaked: notices('flagTweaked'),
    jailbreak: notices('flagJailbreak')
  }

  const labelWords = labelWordsOf(labels)
  const sourcesTitle = t('sourcesWith', { category: props.title })

  return (
    // The hero where Apps has its own.
    <div data-slot='category-front' className='flex flex-col gap-8 pt-1.25 sm:gap-7.5'>
      {front.featured.length === 0 ? null : (
        <HeroCarousel
          listings={front.featured.slice(0, 1)}
          label={t('shelfFeatured')}
          eyebrowFor={() => props.title}
          hrefFor={hrefFor}
          labelWords={labelWords}
          actionLabel={t('view')}
          revealLabel={notices('reveal')}
        />
      )}

      <div data-slot='category-list' className='flex flex-col gap-3'>
        <div data-slot='category-toolbar' className='flex items-center justify-between gap-6'>
          <div className='min-w-0 grow sm:grow-0'>
            <CategorySortControl value={props.sort} />
          </div>
          <p role='status' className='text-callout text-muted-foreground tabular-nums phone:sr-only'>
            {t('resultCount', { count: front.total })}
          </p>
        </div>
        <LockupList
          listings={props.listings}
          label={props.title}
          getLabel={t('view')}
          hrefFor={hrefFor}
          labelWords={labelWords}
          revealLabel={notices('reveal')}
        />
        <Pagination
          className='pt-3'
          label={t('pages')}
          page={props.page}
          total={props.pages}
          hrefFor={(target) => pageHref(front.category, props.sort, target)}
          previousLabel={t('previous')}
          nextLabel={t('next')}
          countLabel={t('pageOf', { page: props.page, total: props.pages })}
        />
      </div>

      {front.sources.length === 0 ? null : (
        <section aria-label={sourcesTitle}>
          <SectionHeader title={sourcesTitle} href='/sources' linkLabel={t('seeAll')} level={2} />
          <Shelf label={sourcesTitle} columns={CHART_COLUMNS} gap={CHART_GAP}>
            {front.sources.map((entry, index) => (
              <div key={entry.slug}>
                <SourceCard
                  source={entry}
                  href={`/sources/${entry.slug}`}
                  appCountLabel={source('appCount', { count: entry.appCount })}
                  trustLabels={trustLabels}
                  healthLabels={healthLabels}
                  flagLabels={flagLabels}
                  rank={index + 1}
                  actionLabel={t('view')}
                />
              </div>
            ))}
          </Shelf>
        </section>
      )}
    </div>
  )
}
