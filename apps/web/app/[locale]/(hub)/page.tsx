import { Suspense } from 'react'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { Flag, Listing } from '@altshelf/constants/catalog'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { CategoryChip } from '@/components/storefront/category-chip'
import { EmptyState } from '@/components/storefront/empty-state'
import { FeatureCard } from '@/components/storefront/feature-card'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { NewsCard } from '@/components/storefront/news-card'
import { PageTitle } from '@/components/storefront/page-title'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { Link } from '@/i18n/navigation'
import { categoryKey } from '@/modules/hub/categories'
import { HubChrome } from '@/modules/hub/chrome'
import { toNewsView } from '@/modules/hub/news-view'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** How many top sources and how many news items the front carries. */
const TOP_SOURCES = 12
const NEWS_ITEMS = 6

/**
 * Every shelf below the fold skips its layout and paint until it comes near the viewport. The front is the one
 * page with sixteen hundred elements, and style and layout were a third of its blocking time on the preview; the
 * intrinsic size keeps the scrollbar honest while a shelf is skipped. The accessibility tree is unaffected.
 */
const BELOW_FOLD = '[content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/** §19.3: a feature card is 11/12 of a phone, half a tablet and a third of a desktop; a chart card is one of five. */
const FEATURE_COLUMN = 'w-11/12 shrink-0 snap-start sm:w-1/2 lg:w-1/3'
const CHART_COLUMN = 'w-40 shrink-0 snap-start sm:w-44 lg:w-52'
const NEWS_COLUMN = 'flex w-11/12 shrink-0 snap-start flex-col gap-1.5 sm:w-1/2 lg:w-1/3'

/**
 * Everything on the front that needs the catalogue (§19.7), in the App Store's order: featured cards, what is new,
 * what the most sources carry, the top sources, a shelf per large category, the latest news, the categories and
 * the numbers.
 *
 * Its own component inside `<Suspense>` so the page is a static shell that streams its data, which is §7.2's
 * model. Reading the catalogue above the boundary makes the whole route build-time work, and a build has no
 * database: CI found that rather than a reviewer, because a local build had one in the environment.
 */
async function Front() {
  const catalogue = hub()
  const [shelves, categories, topSources, news, stats] = await Promise.all([
    catalogue.shelves(),
    catalogue.categories(),
    catalogue.topSources(TOP_SOURCES),
    catalogue.news(NEWS_ITEMS),
    catalogue.stats()
  ])
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const source = await getTranslations('source')
  const notices = await getTranslations('notices')
  const format = await getFormatter()

  const listingsOf = (kind: 'featured' | 'recent' | 'popular'): readonly Listing[] =>
    shelves.find((shelf) => shelf.kind === kind)?.listings ?? []
  const featured = listingsOf('featured')
  const recent = listingsOf('recent')
  const popular = listingsOf('popular')
  const byCategory = shelves.flatMap((shelf) =>
    shelf.kind === 'category' && shelf.listings.length > 0
      ? [{ category: shelf.category, listings: shelf.listings }]
      : []
  )

  if (shelves.every((shelf) => shelf.listings.length === 0) && topSources.length === 0 && news.length === 0) {
    return <EmptyState title={t('emptyTitle')} body={t('emptyBody')} />
  }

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

  const columns = {
    getLabel: source('get'),
    betaLabel: words('beta'),
    revealLabel: notices('reveal'),
    hrefFor
  }

  const numbers: RibbonItem[] = [
    { label: t('numbersSources'), value: format.number(stats.sources) },
    { label: t('numbersApps'), value: format.number(stats.apps) },
    ...(stats.lastIndexedAt === null
      ? []
      : [
          {
            label: t('numbersUpdated'),
            value: format.relativeTime(new Date(stats.lastIndexedAt), new Date(stats.readAt))
          }
        ])
  ]

  return (
    <>
      {featured.length === 0 ? null : (
        <section>
          <SectionHeader title={t('shelfFeatured')} href='/apps' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfFeatured')}>
            {featured.map((listing) => (
              <div key={listing.app.bundleId} className={FEATURE_COLUMN}>
                <FeatureCard
                  listing={listing}
                  eyebrow={words(categoryKey(listing.app.category ?? 'other'))}
                  actionLabel={t('view')}
                  href={hrefFor(listing.app.bundleId)}
                  revealLabel={notices('reveal')}
                />
              </div>
            ))}
          </Shelf>
        </section>
      )}

      {recent.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfRecent')} href='/apps?sort=recent' linkLabel={t('seeAll')} level={2} />
          <LockupColumns listings={recent} label={t('shelfRecent')} {...columns} />
        </section>
      )}

      {popular.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfPopular')} href='/apps' linkLabel={t('seeAll')} level={2} />
          <LockupColumns listings={popular} label={t('shelfPopular')} ranked {...columns} />
        </section>
      )}

      {topSources.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfTopSources')} href='/sources' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfTopSources')}>
            {topSources.map((entry, index) => (
              <div key={entry.slug} className={CHART_COLUMN}>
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

      {byCategory.map((shelf) => (
        <section key={shelf.category} className={BELOW_FOLD}>
          <SectionHeader
            title={words(categoryKey(shelf.category))}
            href={`/apps?category=${shelf.category}`}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={shelf.listings} label={words(categoryKey(shelf.category))} {...columns} />
        </section>
      ))}

      {news.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfNews')} href='/news' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfNews')}>
            {news.map((item) => (
              <div key={`${item.sourceSlug}-${item.id}`} className={NEWS_COLUMN}>
                <NewsCard item={toNewsView(format, item)} level={3} />
                {/* Beside the card rather than inside it: who published an item is the hub's context. */}
                <Link
                  href={`/sources/${item.sourceSlug}`}
                  className='self-start text-sm font-medium text-muted-foreground hover:text-foreground'
                >
                  {item.sourceName}
                </Link>
              </div>
            ))}
          </Shelf>
        </section>
      )}

      {categories.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('browseCategories')} level={2} />
          <div className='flex flex-wrap gap-2'>
            {categories.map((category) => (
              <CategoryChip
                key={category.id}
                label={words(categoryKey(category.id))}
                href={`/apps?category=${category.id}`}
              />
            ))}
          </div>
        </section>
      )}

      {/* The numbers, last and quiet: how much the catalogue holds and how fresh it is. */}
      <section aria-label={t('numbersLabel')} className={cn(BELOW_FOLD, 'border-t border-border/60 pt-6')}>
        <Ribbon items={numbers} />
      </section>
    </>
  )
}

/** What the shell shows while the front is on its way: the featured cards, then a shelf of columns (§19.3). */
function FrontSkeleton() {
  return (
    <div data-slot='home-skeleton' className='flex flex-col gap-8 lg:gap-10'>
      <div className='flex flex-col gap-3'>
        <Skeleton className='h-8 w-40' />
        <div className='flex gap-4 overflow-hidden lg:gap-5'>
          {[0, 1, 2].map((card) => (
            <Skeleton key={card} className={`aspect-3/4 rounded-3xl ${FEATURE_COLUMN}`} />
          ))}
        </div>
      </div>
      <div className='flex flex-col gap-3'>
        <Skeleton className='h-8 w-56' />
        <div className='flex gap-4 overflow-hidden lg:gap-10'>
          {[0, 1, 2].map((column) => (
            <div key={column} className='flex w-11/12 shrink-0 flex-col gap-2 sm:w-80 lg:gap-4'>
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className='h-20 rounded-2xl' />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * The front page of the hub (§19.7).
 *
 * Every app on it links to its canonical page rather than to a source's listing of it: one app is one page whoever
 * carries it, and linking into a source here would make the shelf an advertisement for whichever source happened
 * to be canonical.
 */
export default async function Home(props: PageProps<'/[locale]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and the shell §7.2 depends on
  // stops being static. Every page under `[locale]` calls it; a layout's call does not cover a page, because Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='home'
      title='AltShelf'
      hero={
        <div className='mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10'>
          <PageTitle title='AltShelf' lede={t('tagline')} />
        </div>
      }
    >
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:gap-10 lg:px-10 lg:py-8'>
        <Suspense fallback={<FrontSkeleton />}>
          <Front />
        </Suspense>
      </div>
    </HubChrome>
  )
}
