import Image from 'next/image'
import { getFormatter, getTranslations } from 'next-intl/server'
import type { Flag, Listing } from '@altshelf/constants/catalog'
import { FeatureCard } from '@/components/storefront/feature-card'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { NewsCard } from '@/components/storefront/news-card'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import { isOptimisableImage } from '@/lib/image-hosts'
import { categoryKey } from '@/modules/hub/categories'
import { toNewsView } from '@/modules/hub/news-view'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

const TOP_SOURCES = 12
const NEWS_ITEMS = 6

/** Every shelf below the hero skips its layout and paint until it comes near the viewport, as on the front. */
const BELOW_FOLD = '[content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/** §20.6: chart cards five across from `xl`; event cards three across from `lg`. */
const CHART_COLUMNS = 'shelf-cols-11/5 sm:shelf-cols-3 lg:shelf-cols-4 xl:shelf-cols-5'
const EVENT_COLUMNS = 'shelf-cols-1 sm:shelf-cols-2 lg:shelf-cols-3'

/**
 * `apps.apple.com`'s Apps page (spec §20.8), which is what `/apps` shows until the reader asks for something: the
 * hero carousel of the featured apps under the ambient glow, "New and updated" as a three-row lockup shelf, the
 * top sources as chart cards, one lockup shelf per large category, and the latest news as event cards.
 *
 * A server component, read once per request under the catalogue's cache tags, and handed to the browse island as
 * a rendered tree: the island decides whether to show it or the results, and never has to fetch it.
 *
 * The glow is the App Store's `.glow`: the first card's artwork, blurred 60px at 1.5 scale, behind the page's top,
 * so the ground around the hero takes the artwork's colour. The App Store follows the current card; this follows
 * the first, which is what a reader sees before they page.
 */
export async function AppsFront() {
  const catalogue = hub()
  const [shelves, topSources, news] = await Promise.all([
    catalogue.shelves(),
    catalogue.topSources(TOP_SOURCES),
    catalogue.news(NEWS_ITEMS)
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
  const byCategory = shelves.flatMap((shelf) =>
    shelf.kind === 'category' && shelf.listings.length > 0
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
    getLabel: t('view'),
    betaLabel: words('beta'),
    revealLabel: notices('reveal'),
    hrefFor
  }

  const glow = featured[0]?.app.screenshots?.[0]?.url

  return (
    <div data-slot='apps-front' className='flex flex-col gap-8 lg:gap-10'>
      {featured.length === 0 ? null : (
        // `isolate`, so the glow's negative z-index stays inside this section and paints over the page ground
        // rather than behind it.
        <section data-slot='apps-hero' className='relative isolate'>
          {glow === undefined ? null : (
            <div
              data-slot='ambient-glow'
              aria-hidden='true'
              className='pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10 overflow-visible'
            >
              <Image
                src={glow}
                alt=''
                fill
                sizes='100vw'
                unoptimized={!isOptimisableImage(glow)}
                className='scale-150 object-cover opacity-60 blur-3xl'
              />
            </div>
          )}
          <Shelf label={t('shelfFeatured')} columns='shelf-cols-1' gap='shelf-gap-5' dots>
            {featured.map((listing) => (
              <div key={listing.app.bundleId}>
                <FeatureCard
                  listing={listing}
                  layout='hero'
                  level={2}
                  eyebrow={eyebrowFor(listing)}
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

      {topSources.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfTopSources')} href='/sources' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfTopSources')} columns={CHART_COLUMNS} gap='shelf-gap-3 lg:shelf-gap-5'>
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
            href={`/apps?category=${shelf.category}`}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={shelf.listings} label={words(categoryKey(shelf.category))} {...columns} />
        </section>
      ))}

      {news.length === 0 ? null : (
        <section className={BELOW_FOLD}>
          <SectionHeader title={t('shelfHappening')} href='/news' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfHappening')} columns={EVENT_COLUMNS}>
            {news.map((item) => (
              <div key={`${item.sourceSlug}-${item.id}`}>
                <NewsCard item={toNewsView(format, item)} level={3} />
              </div>
            ))}
          </Shelf>
        </section>
      )}
    </div>
  )
}
