import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { AppView, Flag, Listing } from '@altshelf/constants/catalog'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { AppIcon } from '@/components/storefront/app-icon'
import { CategoryTile } from '@/components/storefront/category-tile'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { IntentLink } from '@/components/storefront/intent-link'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { NewsCard } from '@/components/storefront/news-card'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceCard } from '@/components/storefront/source-card'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { CATEGORY_ITEMS, categoryHref, categoryKey } from '@/modules/hub/categories'
import { HubChrome } from '@/modules/hub/chrome'
import { toNewsView } from '@/modules/hub/news-view'
import { organization, webSite } from '@/modules/seo/structured-data'
import { Install } from '@/modules/shell/install'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { appTarget } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The title and the description are the site's own, from the root layout. */
export async function generateMetadata(props: PageProps<'/[locale]/[store]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  // Whole as it is: the layout adds the site's name to every other title.
  return {
    ...(await pageMetadata({ title: 'AltShelf', description: t('ogSubtitle'), canonical: '/' })),
    title: { absolute: 'AltShelf' }
  }
}

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** How many top sources and how many news items the front carries. */
const TOP_SOURCES = 12
const NEWS_ITEMS = 6
/** How many of the largest categories have a shelf here. */
const CATEGORY_SHELVES = 3

/**
 * Every shelf below the fold skips its layout and paint until it comes near the viewport. The front is the one
 * page with sixteen hundred elements, and style and layout were a third of its blocking time on the preview; the
 * intrinsic size keeps the scrollbar honest while a shelf is skipped. The accessibility tree is unaffected. What
 * skips its paint also clips it, so the section bleeds as its shelf does.
 */
const BELOW_FOLD = 'bleed [content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/**
 * §19.3: whole cards across the column, as apps.apple.com fits them — one Today card on a phone, two on a tablet,
 * three on a desktop; chart cards two across on a phone and a tablet, four from `lg`, five from `xl`.
 */
const CHART_COLUMNS = 'shelf-cols-2 lg:shelf-cols-4 xl:shelf-cols-5'
/** The charts dump: 20 between chart cards on a phone and a tablet, 24 from `lg`. */
const CHART_GAP = 'shelf-gap-5 lg:shelf-gap-6'
/** Event cards: a fixed 298 below `lg`, as the Apps dump lays them, then three across. */
const NEWS_COLUMNS = '[grid-auto-columns:298px] lg:shelf-cols-3'

interface FrontProps {
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
}

/** A row of Today cards, and the level their titles sit at in the page's outline. */
interface TodayRowProps {
  listings: readonly Listing[]
  level: 2 | 3
}

/**
 * Everything on the front that needs the catalogue (§19.7), in the App Store's order: featured cards, what is new,
 * what the most sources carry, the top sources, a shelf per large category, the latest news, the categories and
 * the numbers.
 *
 * Its own component, awaited by the page: the shell and the body read as two things, which is §20.6's
 * model. Reading the catalogue above the boundary makes the whole route build-time work, and a build has no
 * database: CI found that rather than a reviewer, because a local build had one in the environment.
 */
async function Front(props: FrontProps) {
  const catalogue = hub()
  const store = props.store
  const [shelves, categories, topSources, news, stats, now] = await Promise.all([
    catalogue.shelves(store),
    catalogue.categories(store),
    catalogue.topSources(TOP_SOURCES, store),
    catalogue.news(NEWS_ITEMS, store),
    catalogue.stats(),
    catalogue.instant()
  ])
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const source = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')
  const format = await getFormatter()

  const listingsOf = (kind: 'featured' | 'recent' | 'popular'): readonly Listing[] =>
    shelves.find((shelf) => shelf.kind === kind)?.listings ?? []
  const featured = listingsOf('featured')
  const recent = listingsOf('recent')
  const popular = listingsOf('popular')
  /** The apps the page already holds in a category, each once, which are what its tile is painted from. */
  const appsIn = (category: string): readonly AppView[] => [
    ...new Map(
      shelves
        .flatMap((shelf) => shelf.listings)
        .filter((listing) => listing.app.category === category)
        .map((listing) => [listing.app.bundleId, listing.app])
    ).values()
  ]
  const byCategory = shelves
    .flatMap((shelf) =>
      shelf.kind === 'category' && shelf.listings.length > 0
        ? [{ category: shelf.category, listings: shelf.listings }]
        : []
    )
    .slice(0, CATEGORY_SHELVES)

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

  // The tab in a Today card's corner is the app's category; an app filed under Other, or under nothing, gets the
  // shelf's own word, as the App Store's cards say Featured rather than a category nobody chose.
  const eyebrowFor = (listing: Listing): string =>
    listing.app.category === undefined || listing.app.category === 'other'
      ? t('shelfFeatured')
      : words(categoryKey(listing.app.category))

  // Two cards to a Today row, from the featured shelf: the first row leads the page, the second sits under the
  // Featured section's title, as the App Store's Today groups its cards.
  const rows = [featured.slice(0, 2), featured.slice(2, 4)].filter((row) => row.length > 0)

  function TodayRow(rowProps: TodayRowProps) {
    return (
      <div data-slot='today-row' className='today-row sm:pb-4.5'>
        {rowProps.listings.map((listing, index) => (
          <EditorialCard
            key={listing.app.bundleId}
            variant='today'
            listing={listing}
            level={rowProps.level}
            stretch={index === 0}
            eyebrow={eyebrowFor(listing)}
            action={<GetButton target={appTarget(listing)} label={source('get')} tone='clear' />}
            labelWords={labelWordsOf(labels)}
            href={hrefFor(listing.app.bundleId)}
            revealLabel={notices('reveal')}
          />
        ))}
      </div>
    )
  }

  const columns = {
    getLabel: source('get'),
    labelWords: labelWordsOf(labels),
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
            // A date rather than "two hours ago": the page is kept for a day, and only a date stays true (ADR 0048).
            value: format.dateTime(new Date(stats.lastIndexedAt), 'short')
          }
        ])
  ]

  return (
    <>
      {/* The App Store's Today leads with a row of two cards and no heading; the first is stretched. Each card's
          title is a section of the page, so it sits at the level a section title would. */}
      {rows[0] === undefined ? null : (
        <section aria-label={t('shelfFeatured')}>
          <TodayRow listings={rows[0]} level={2} />
        </section>
      )}

      {recent.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfRecent')} href='/apps?sort=recent' linkLabel={t('seeAll')} level={2} />
          <LockupColumns listings={recent} label={t('shelfRecent')} {...columns} />
        </section>
      )}

      {/* Then Today's sections: a title, a lede, and a row of two more cards, the stretched one alternating. */}
      {rows[1] === undefined ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader
            title={t('shelfFeatured')}
            lede={t('featuredLede')}
            href='/apps'
            linkLabel={t('seeAll')}
            level={2}
          />
          <TodayRow listings={rows[1]} level={3} />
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
          <Shelf label={t('shelfTopSources')} columns={CHART_COLUMNS} gap={CHART_GAP}>
            {topSources.map((entry, index) => (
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

      {byCategory.map((shelf) => (
        <section key={shelf.category} className={BELOW_FOLD}>
          <SectionHeader
            title={words(categoryKey(shelf.category))}
            href={categoryHref(shelf.category)}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={shelf.listings} label={words(categoryKey(shelf.category))} {...columns} />
        </section>
      ))}

      {news.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfNews')} href='/news' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfNews')} columns={NEWS_COLUMNS}>
            {news.map((item) => (
              <div key={`${item.sourceSlug}-${item.id}`} className='flex flex-col gap-1.5'>
                <NewsCard
                  item={toNewsView(format, item, { pinned: source('newsPinned'), now })}
                  level={3}
                  icon={
                    item.imageUrl !== undefined ? undefined : item.listing === undefined ? (
                      <SourceIcon source={item.source} size='hero' />
                    ) : (
                      <AppIcon app={item.listing.app} size='hero' revealLabel={notices('reveal')} />
                    )
                  }
                />
                {/* Beside the card rather than inside it: who published an item is the hub's context. */}
                <IntentLink
                  href={`/sources/${item.sourceSlug}`}
                  className='self-start text-sm font-medium text-muted-foreground hover:text-foreground'
                >
                  {item.sourceName}
                </IntentLink>
              </div>
            ))}
          </Shelf>
        </section>
      )}

      <Install isOffered className='my-8' />

      {categories.length === 0 ? null : (
        <section className={BELOW_FOLD} aria-label={t('browseCategories')}>
          <SectionHeader title={t('browseCategories')} level={2} />
          {/* A tile per category the catalogue holds. */}
          <div
            data-slot='category-tiles'
            className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5'
          >
            {CATEGORY_ITEMS.filter((item) => categories.some((category) => category.id === item.id)).map((item) => (
              <CategoryTile
                key={item.id}
                label={words(categoryKey(item.id))}
                href={categoryHref(item.id)}
                icon={item.icon}
                apps={appsIn(item.id)}
                tint={item.tint}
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

/**
 * The front page of the hub (§19.7).
 *
 * Every app on it links to its canonical page rather than to a source's listing of it: one app is one page whoever
 * carries it, and linking into a source here would make the shelf an advertisement for whichever source happened
 * to be canonical.
 */
export default async function Home(props: PageProps<'/[locale]/[store]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and the shell §7.2 depends on
  // stops being static. Every page under `[locale]` calls it; a layout's call does not cover a page, because Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='today'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={t('today')} accessory={<StorePill known={storeOf(params.store)} />} />
        </div>
      }
    >
      <div
        data-slot='front-stack'
        className='mx-auto flex max-w-(--measure) flex-col gap-8 px-(--gutter) pt-2 pb-6 sm:gap-7.5 sm:pt-6 lg:pt-4 lg:pb-8'
      >
        {await Front({ store: storeOf(params.store) })}
      </div>
      <JsonLd data={[webSite(), organization()]} />
    </HubChrome>
  )
}
