import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { Globe02Icon } from '@hugeicons/core-free-icons'
import type { Listing } from '@altshelf/constants/catalog'
import { Icon } from '@altshelf/ui/components/icon'
import { AppRow } from '@/components/storefront/app-row'
import { EmptyState } from '@/components/storefront/empty-state'
import { FeatureCard } from '@/components/storefront/feature-card'
import { NewsCard } from '@/components/storefront/news-card'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ReportLink } from '@/components/storefront/report-link'
import { SectionHeader } from '@/components/storefront/section-header'
import { ShareButton } from '@/components/storefront/share-button'
import { Shelf } from '@/components/storefront/shelf'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'
import { StoreSwitch } from '@/components/storefront/store-switch'
import { Text } from '@/components/storefront/text'
import { repository } from '@/data/repository'
import { siteUrl } from '@/lib/site'
import { categoryKey } from '@/modules/hub/categories'
import { toNewsView } from '@/modules/hub/news-view'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { InstallActions } from '@/modules/storefront/install-actions'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'
import { SourceHeader } from '@/modules/storefront/source-header'

/** How many lockups the home shows before See all. Four rows of three on a desktop, as apps.apple.com's grids. */
const APPS_ON_HOME = 12

/** How many Today cards a source's Featured shelf holds when the publisher chose none. */
const FEATURED_FALLBACK = 6

/** How many news cards the home shelves before See all. */
const NEWS_ON_HOME = 6

/** Whole cards across the shelf (§19.3): one Today card on a phone, two on a tablet, three on a desktop. */
const FEATURE_COLUMNS = 'shelf-cols-1 sm:shelf-cols-2 lg:shelf-cols-3'

/** News cards fit the same way. */
const NEWS_COLUMNS = FEATURE_COLUMNS

/**
 * What the Featured shelf holds: the publisher's `featuredApps` in their order, else the first listings that have
 * artwork to fill a card with. A card with no screenshot is the icon on the tint, which is a fallback rather than
 * a feature, so the fallback shelf takes only apps with screenshots and shows nothing when none has any.
 */
function featuredOf(featuredApps: readonly string[], listings: readonly Listing[]): readonly Listing[] {
  const chosen = featuredApps
    .map((bundleId) => listings.find((listing) => listing.app.bundleId === bundleId))
    .filter((listing) => listing !== undefined)
  if (chosen.length > 0) {
    return chosen
  }

  return listings.filter((listing) => (listing.app.screenshots?.length ?? 0) > 0).slice(0, FEATURED_FALLBACK)
}

/**
 * One source's storefront. ADR 0004: every source page is the storefront.
 *
 * No `generateStaticParams`, per §7.2: the catalogue is a few hundred sources and tens of thousands of app pages,
 * and enumerating them would make every deploy reach the database before anything could serve. The page renders on
 * first request and is cached under `source:<slug>`.
 */
export async function generateMetadata(props: PageProps<'/[locale]/sources/[slug]'>): Promise<Metadata> {
  const params = await props.params
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }
  const t = await getTranslations('source')

  return pageMetadata({
    title: source.name,
    description: source.subtitle ?? source.description ?? t('metaSource', { name: source.name }),
    canonical: `/sources/${source.slug}`
  })
}

/**
 * The source's front (§19.7): the hero, the store switch on a phone, the feed chip, the notices, Featured, News,
 * Apps, About, and the report link. A source with nothing in it shows the hero and one empty state.
 */
export default async function SourcePage(props: PageProps<'/[locale]/sources/[slug]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const catalog = repository()
  const source = await catalog.source(params.slug)
  if (source === null) {
    notFound()
  }

  const [listings, news] = await Promise.all([catalog.listings(source.slug), catalog.news(source.slug)])
  const notices = source.trust === 'unverified' ? ['unverified', ...source.flags] : source.flags
  const t = await getTranslations('source')
  const hub = await getTranslations('hub')
  const app = await getTranslations('app')
  const words = await getTranslations('notices')
  const preferences = await getTranslations('settings')
  const format = await getFormatter()

  /** The flags in the `notices` namespace's words, keyed by the flag `CONTEXT.md` fixes. */
  const flagKeys: Record<string, string> = {
    nsfw: 'flagNsfw',
    tweaked: 'flagTweaked',
    jailbreak: 'flagJailbreak'
  }

  const storeOptions = [
    { value: 'all', label: preferences('storeAll') },
    { value: 'pal', label: preferences('storePal') },
    { value: 'classic', label: preferences('storeClassic') },
    { value: 'sidestore', label: preferences('storeSidestore') }
  ] as const

  const home = `/sources/${source.slug}`
  const hrefFor = (bundleId: string) => `${home}/apps/${encodeURIComponent(bundleId)}`
  const featured = featuredOf(source.featuredApps, listings)
  const website = source.website === undefined ? undefined : new URL(source.website)

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='home'
      navTitle={source.name}
      hero={
        <SourceHeader
          source={source}
          listings={listings}
          newsCount={news.length}
          actions={
            <>
              <InstallActions
                feedUrl={source.feedUrl}
                label={t('addToClient')}
                title={t('addToClientTitle', { name: source.name })}
                tone='tint'
              />
              <ShareButton
                tone='tint'
                url={siteUrl(home)}
                title={source.name}
                label={t('share')}
                copiedLabel={t('copiedLink')}
              />
            </>
          }
        />
      }
    >
      {/* The store switch lives in the sidebar from `lg`; a phone has no sidebar, so it sits under the hero where
          the App Store puts its own segmented controls. */}
      <div data-slot='source-store-switch' className='px-4 pt-4 sm:px-6 lg:hidden'>
        <StoreSwitch label={preferences('storeLabel')} options={storeOptions} />
      </div>

      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:gap-10 lg:px-10 lg:py-8'>
        <div className='flex flex-wrap items-center gap-3'>
          <SourceUrlChip
            label={t('feedLabel')}
            url={source.feedUrl}
            copyLabel={t('copyAddress')}
            copiedLabel={t('copied')}
          />
        </div>

        {notices.length === 0 ? null : (
          <div className='flex flex-col gap-3'>
            {notices.map((notice) => (
              <NoticeGate key={notice} notice={notice}>
                <p>
                  {notice === 'unverified'
                    ? words('unverified')
                    : words('flagged', { label: words(flagKeys[notice] ?? notice) })}
                </p>
              </NoticeGate>
            ))}
          </div>
        )}

        {listings.length === 0 ? (
          <EmptyState
            title={t('appsEmptyTitle')}
            body={t('appsEmptyBody')}
            action={
              <InstallActions
                feedUrl={source.feedUrl}
                label={t('addAnyway')}
                title={t('addToClientTitle', { name: source.name })}
                size='sm'
              />
            }
          />
        ) : (
          <>
            {featured.length === 0 ? null : (
              <section aria-label={t('featured')}>
                <SectionHeader title={t('featured')} level={2} />
                <Shelf label={t('featured')} columns={FEATURE_COLUMNS}>
                  {featured.map((listing) => (
                    <div key={listing.app.bundleId}>
                      <FeatureCard
                        listing={listing}
                        eyebrow={
                          listing.app.category === undefined || listing.app.category === 'other'
                            ? t('featured')
                            : app(categoryKey(listing.app.category))
                        }
                        actionLabel={hub('view')}
                        href={hrefFor(listing.app.bundleId)}
                        revealLabel={words('reveal')}
                      />
                    </div>
                  ))}
                </Shelf>
              </section>
            )}

            {news.length === 0 ? null : (
              <section aria-label={t('news')}>
                <SectionHeader title={t('news')} href={`${home}/news`} linkLabel={t('seeAll')} level={2} />
                <Shelf label={t('news')} columns={NEWS_COLUMNS}>
                  {news.slice(0, NEWS_ON_HOME).map((item) => (
                    <div key={item.id}>
                      <NewsCard item={toNewsView(format, item)} level={3} />
                    </div>
                  ))}
                </Shelf>
              </section>
            )}

            <section aria-label={t('apps')}>
              <SectionHeader title={t('apps')} href={`${home}/apps`} linkLabel={t('seeAll')} level={2} />
              <div className='grid gap-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-6'>
                {listings.slice(0, APPS_ON_HOME).map((listing) => (
                  <AppRow
                    key={listing.app.bundleId}
                    listing={listing}
                    label={hub('view')}
                    betaLabel={app('beta')}
                    href={hrefFor(listing.app.bundleId)}
                    revealLabel={words('reveal')}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        {source.description === undefined && website === undefined ? null : (
          <section aria-label={t('about')}>
            <SectionHeader title={t('about')} level={2} />
            <div className='grid gap-6 lg:grid-cols-2 lg:gap-10'>
              {source.description === undefined ? null : (
                <Text clamp={5} moreLabel={t('more')} className='text-base lg:text-sm lg:leading-relaxed'>
                  {source.description}
                </Text>
              )}
              {website === undefined ? null : (
                <dl className='self-start'>
                  <dt className='text-sm text-muted-foreground'>{t('website')}</dt>
                  <dd>
                    <a
                      href={source.website}
                      rel='noopener noreferrer'
                      className='inline-flex items-center gap-1.5 text-base font-medium text-primary hover:underline'
                    >
                      <Icon icon={Globe02Icon} size={16} strokeWidth={2} />
                      <span className='sr-only'>{t('website')} </span>
                      {website.hostname}
                    </a>
                  </dd>
                </dl>
              )}
            </div>
          </section>
        )}

        <ReportLink href={reportHref(source.slug, source.feedUrl)} label={t('report')} />
      </div>
    </StorefrontChrome>
  )
}
