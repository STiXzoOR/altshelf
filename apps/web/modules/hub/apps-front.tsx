import { getFormatter, getTranslations } from 'next-intl/server'
import type { AppView, Flag, Listing } from '@altshelf/constants/catalog'
import { JsonLd } from '@/components/json-ld'
import { AppIcon } from '@/components/storefront/app-icon'
import { CategoryChip } from '@/components/storefront/category-chip'
import { CategoryTile } from '@/components/storefront/category-tile'
import { EmptyState } from '@/components/storefront/empty-state'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { HeroCarousel } from '@/components/storefront/hero-carousel'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { NewsCard } from '@/components/storefront/news-card'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceCard } from '@/components/storefront/source-card'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import type { CategoryScope } from '@/data/hub-types'
import { categoryHref, categoryIcon, categoryKey, categoryTint, listedCategories } from '@/modules/hub/categories'
import { listHref } from '@/modules/hub/list-address'
import { toNewsView } from '@/modules/hub/news-view'
import { collection } from '@/modules/seo/structured-data'
import { appLinks } from '@/modules/seo/trails'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { EMULATORS_HREF, GAMES_HREF, GAMES_LIST } from '@/modules/shell/tabs'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

const TOP_SOURCES = 12
const NEWS_ITEMS = 6

/**
 * Every shelf below the hero skips its layout and paint until it comes near the viewport, as on the front. What skips its
 * paint also clips it, so the section bleeds as its shelf does: a shelf runs to the screen's edge, and not to the column's.
 */
const BELOW_FOLD = 'bleed [content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/** §20.6: chart cards two across below `lg`, four from it and five from `xl`; event cards three across from `lg`. */
const CHART_COLUMNS = 'shelf-cols-2 lg:shelf-cols-4 xl:shelf-cols-5'
/** The charts dump: 20 between chart cards on a phone and a tablet, 24 from `lg` — five 200.8 columns at 1440. */
const CHART_GAP = 'shelf-gap-5 lg:shelf-gap-6'
/** The Apps dump's event cards: a fixed 298 below `lg`, as the lockups, then three across. */
const EVENT_COLUMNS = '[grid-auto-columns:298px] lg:shelf-cols-3'

/** How many emulators the shelf in Games holds. */
const EMULATORS = 15

/** How many of the largest categories have a shelf. */
const CATEGORY_SHELVES = 3

interface AppsFrontProps {
  /** Which apps the page is about: everything but games on Apps, and only them on Games. */
  scope: CategoryScope
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
}

/**
 * `apps.apple.com`'s Apps page (spec §20.8), which is what `/apps` shows until the reader asks for something, and Games
 * (redesign §5): the hero carousel of the featured apps over the page wash, then lockup shelves of what is new and what
 * the most sources carry.
 *
 * Apps has the rest of it around those: the categories as chips and as tiles, the top sources as chart cards, one shelf
 * per large category, and the latest news as event cards. Games is one category, so it has none of that, and its first
 * shelf is the emulators.
 *
 * A server component. Apps hands it to the browse island as a rendered tree: the island decides whether to show it or
 * the results, and never has to fetch it.
 */
export async function AppsFront(props: AppsFrontProps) {
  const catalogue = hub()
  const store = props.store
  const only = 'only' in props.scope ? props.scope.only : undefined
  const isWhole = only === undefined
  const [shelves, emulators, categories, topSources, news, now] = await Promise.all([
    catalogue.shelves(store, props.scope),
    only === 'games' ? catalogue.emulators(store, EMULATORS) : [],
    isWhole ? catalogue.categories(store) : [],
    isWhole ? catalogue.topSources(TOP_SOURCES, store) : [],
    isWhole ? catalogue.news(NEWS_ITEMS, store) : [],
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
  const listed = listedCategories(categories)
  const appsIn = (category: string): readonly AppView[] =>
    shelves
      .flatMap((shelf) => (shelf.kind === 'category' && shelf.category === category ? shelf.listings : []))
      .map((listing) => listing.app)
  // Never an "Other" shelf: the App Store would not shelve what it could not name. Other stays a chip and a tile.
  const byCategory = shelves
    .flatMap((shelf) =>
      shelf.kind === 'category' && shelf.category !== 'other' && shelf.listings.length > 0
        ? [{ category: shelf.category, listings: shelf.listings }]
        : []
    )
    .slice(0, CATEGORY_SHELVES)

  if (only !== undefined && recent.length === 0) {
    // The address is right, and the store is the reason (ADR 0043).
    return (
      <EmptyState
        title={t('categoryEmptyTitle')}
        body={t('categoryEmptyBody', { category: words(categoryKey(only)) })}
      />
    )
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

  // On a page about one category its name says nothing about a card.
  const eyebrowFor = (listing: Listing): string =>
    !isWhole || listing.app.category === undefined || listing.app.category === 'other'
      ? t('shelfFeatured')
      : words(categoryKey(listing.app.category))

  const columns = {
    getLabel: source('get'),
    labelWords: labelWordsOf(labels),
    revealLabel: notices('reveal'),
    hrefFor
  }

  return (
    // The hero 16 under the title's box on every device, as approved: the title's own 11 and these 5.
    <div data-slot='apps-front' className='flex flex-col gap-8 pt-1.25 sm:gap-7.5'>
      {featured.length === 0 ? null : (
        <HeroCarousel
          listings={featured}
          label={t('shelfFeatured')}
          eyebrowFor={eyebrowFor}
          hrefFor={hrefFor}
          labelWords={labelWordsOf(labels)}
          actionLabel={source('get')}
          revealLabel={notices('reveal')}
          // 45 under the card to the next shelf's title, as the Apps and grouping dumps both have: 15 here and the 30
          // between sections.
          className='sm:pb-3.75'
        />
      )}

      {/* Below the hero, as approved, and not on a desktop, whose sidebar lists the same categories. Links 8 apart, in one
          row that scrolls under the gutter. The row is bled by the glass's shadow, 10px down with a blur of 30, because a
          scroller clips at its own box. */}
      {listed.length === 0 ? null : (
        <div
          role='group'
          aria-label={t('browseCategories')}
          data-slot='category-chips'
          className='no-scrollbar -mx-6.25 -mt-5 -mb-10 flex gap-2 overflow-x-auto px-6.25 pt-5 pb-10 desktop:hidden'
        >
          {listed.map((category) => (
            <CategoryChip key={category} label={words(categoryKey(category))} href={categoryHref(category)} />
          ))}
        </div>
      )}

      {emulators.length === 0 ? null : (
        <section aria-label={t('emulators')} className={BELOW_FOLD}>
          <SectionHeader title={t('emulators')} href={EMULATORS_HREF} linkLabel={t('seeAll')} level={2} />
          <LockupColumns listings={emulators} label={t('emulators')} {...columns} />
        </section>
      )}

      {recent.length === 0 ? null : (
        <section aria-label={t('shelfRecent')} className={BELOW_FOLD}>
          <SectionHeader
            title={t('shelfRecent')}
            href={isWhole ? '/apps?sort=recent' : listHref(GAMES_LIST, { order: 'recent', page: 1 })}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={recent} label={t('shelfRecent')} {...columns} />
        </section>
      )}

      {popular.length === 0 ? null : (
        <section aria-label={t('shelfPopular')} className={BELOW_FOLD}>
          <SectionHeader
            title={t('shelfPopular')}
            {...(isWhole ? {} : { href: listHref(GAMES_LIST, { order: 'sources', page: 1 }), linkLabel: t('seeAll') })}
            level={2}
          />
          <LockupColumns listings={popular} label={t('shelfPopular')} ranked {...columns} />
        </section>
      )}

      {topSources.length === 0 ? null : (
        <section aria-label={t('shelfTopSources')} className={BELOW_FOLD}>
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
        <section key={shelf.category} aria-label={words(categoryKey(shelf.category))} className={BELOW_FOLD}>
          <SectionHeader
            title={words(categoryKey(shelf.category))}
            href={categoryHref(shelf.category)}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={shelf.listings} label={words(categoryKey(shelf.category))} {...columns} />
        </section>
      ))}

      {listed.length === 0 ? null : (
        <section aria-label={t('categories')} className={BELOW_FOLD}>
          <SectionHeader title={t('categories')} level={2} />
          <div data-slot='category-tiles' className='grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'>
            {listed.map((category) => (
              <CategoryTile
                key={category}
                label={words(categoryKey(category))}
                href={categoryHref(category)}
                icon={categoryIcon(category)}
                apps={appsIn(category)}
                tint={categoryTint(category)}
              />
            ))}
          </div>
        </section>
      )}

      {news.length === 0 ? null : (
        <section aria-label={t('shelfHappening')} className={BELOW_FOLD}>
          <SectionHeader title={t('shelfHappening')} href='/news' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfHappening')} columns={EVENT_COLUMNS}>
            {news.map((item) => (
              <div key={`${item.sourceSlug}-${item.id}`}>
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
              </div>
            ))}
          </Shelf>
        </section>
      )}
      <JsonLd
        data={[
          collection({
            path: isWhole ? '/apps' : GAMES_HREF,
            name: isWhole ? t('browseTitle') : t('games'),
            description: isWhole ? t('browseLede') : t('gamesLede'),
            items: appLinks([...featured, ...recent, ...popular])
          })
        ]}
      />
    </div>
  )
}
