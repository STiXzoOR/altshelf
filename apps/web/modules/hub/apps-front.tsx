import { getFormatter, getTranslations } from 'next-intl/server'
import type { Flag, Listing } from '@altshelf/constants/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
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
import { categoryKey } from '@/modules/hub/categories'
import { toNewsView } from '@/modules/hub/news-view'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

const TOP_SOURCES = 12
const NEWS_ITEMS = 6

/** Every shelf below the hero skips its layout and paint until it comes near the viewport, as on the front. */
const BELOW_FOLD = '[content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/** §20.6: chart cards two across below `lg`, four from it and five from `xl`; event cards three across from `lg`. */
const CHART_COLUMNS = 'shelf-cols-2 lg:shelf-cols-4 xl:shelf-cols-5'
/** The charts dump: 20 between chart cards on a phone and a tablet, 24 from `lg` — five 200.8 columns at 1440. */
const CHART_GAP = 'shelf-gap-5 lg:shelf-gap-6'
/** The Apps dump's event cards: a fixed 298 below `lg`, as the lockups, then three across. */
const EVENT_COLUMNS = '[grid-auto-columns:298px] lg:shelf-cols-3'

interface AppsFrontProps {
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
}

/**
 * `apps.apple.com`'s Apps page (spec §20.8), which is what `/apps` shows until the reader asks for something: the
 * hero carousel of the featured apps over the page wash, "New and updated" as a three-row lockup shelf, the
 * top sources as chart cards, one lockup shelf per large category, and the latest news as event cards.
 *
 * A server component, read once per request under the catalogue's cache tags, and handed to the browse island as
 * a rendered tree: the island decides whether to show it or the results, and never has to fetch it.
 */
export async function AppsFront(props: AppsFrontProps) {
  const catalogue = hub()
  const store = props.store
  const [shelves, topSources, news, now] = await Promise.all([
    catalogue.shelves(store),
    catalogue.topSources(TOP_SOURCES, store),
    catalogue.news(NEWS_ITEMS, store),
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
  // Never an "Other" shelf: the App Store would not shelve what it could not name. Other stays a chip and a row.
  const byCategory = shelves.flatMap((shelf) =>
    shelf.kind === 'category' && shelf.category !== 'other' && shelf.listings.length > 0
      ? [{ category: shelf.category, listings: shelf.listings }]
      : []
  )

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

  const eyebrowFor = (listing: Listing): string =>
    listing.app.category === undefined || listing.app.category === 'other'
      ? t('shelfFeatured')
      : words(categoryKey(listing.app.category))

  const columns = {
    getLabel: source('get'),
    labelWords: labelWordsOf(labels),
    revealLabel: notices('reveal'),
    hrefFor
  }

  return (
    // The card 21 under the chips on a phone and 22 from lg (the Apps dump): the chips row's 16 and this.
    <div data-slot='apps-front' className='flex flex-col gap-8 pt-1.25 sm:gap-7.5 sm:pt-1.5'>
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

      {recent.length === 0 ? null : (
        <section aria-label={t('shelfRecent')} className={BELOW_FOLD}>
          <SectionHeader title={t('shelfRecent')} href='/apps?sort=recent' linkLabel={t('seeAll')} level={2} />
          <LockupColumns listings={recent} label={t('shelfRecent')} {...columns} />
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
            href={`/categories/${encodeURIComponent(shelf.category)}`}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={shelf.listings} label={words(categoryKey(shelf.category))} {...columns} />
        </section>
      ))}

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
    </div>
  )
}
