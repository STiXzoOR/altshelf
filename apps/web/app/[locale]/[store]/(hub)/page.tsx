import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { NewsCard } from '@/components/storefront/news-card'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { PicksCard } from '@/components/storefront/picks-card'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceIcon } from '@/components/storefront/source-icon'
import { SourceRow } from '@/components/storefront/source-row'
import { SourceSpotlight } from '@/components/storefront/source-spotlight'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import { hub } from '@/data/hub'
import type { TodayFront } from '@/data/hub-types'
import { tintStyle } from '@/lib/tint'
import { categoryKey } from '@/modules/hub/categories'
import { HubChrome } from '@/modules/hub/chrome'
import { listHref } from '@/modules/hub/list-address'
import { toNewsView } from '@/modules/hub/news-view'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { CATALOGUE_LIST } from '@/modules/shell/tabs'
import { appTarget } from '@/modules/storefront/get-links'
import { sharePreview } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The title and the description are the site's own, from the root layout. */
export async function generateMetadata(props: PageProps<'/[locale]/[store]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return {
    alternates: { canonical: '/' },
    ...(await sharePreview({ title: 'AltShelf', description: t('ogSubtitle'), canonical: '/' }))
  }
}

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** How many of the top sources the page offers: two rows of three. */
const SOURCES_SHOWN = 6

/**
 * Every shelf below the fold skips its layout and paint until it comes near the viewport. Style and layout were a third
 * of this page's blocking time on the preview; the intrinsic size keeps the scrollbar honest while a shelf is skipped.
 * The accessibility tree is unaffected. What skips its paint also clips it, so the section bleeds as its shelf does.
 */
const BELOW_FOLD = 'bleed [content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/** Event cards: a fixed 298 below `lg`, then three across. */
const NEWS_COLUMNS = '[grid-auto-columns:298px] lg:shelf-cols-3'

interface FrontProps {
  front: TodayFront
}

/**
 * Today's cards and shelves (redesign §7.6), in the approved order: the feature, an app beside a source's picks, what is
 * new, the spotlight, what the most sources carry, sources to start with and the news.
 *
 * What stands on each is `hub().today`'s choice. A card or a shelf with nothing in it is not here, and leaves no heading.
 */
async function Front(props: FrontProps) {
  const front = props.front
  const now = await hub().instant()
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const get = await getTranslations('get')
  const source = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')
  const format = await getFormatter()
  const app = front.app
  const feature = front.feature
  const picks = front.picks
  const spotlight = front.spotlight

  const shared = {
    getLabel: source('get'),
    hrefFor,
    labelWords: labelWordsOf(labels),
    revealLabel: notices('reveal')
  }
  const trustLabels: TrustLabels = {
    official: source('trustOfficial'),
    developer: source('trustDeveloper'),
    community: source('trustCommunity'),
    unverified: source('trustUnverified')
  }

  // An app filed under Other, or under nothing, is Featured rather than in a category nobody chose.
  const eyebrowFor = (listing: Listing): string =>
    listing.app.category === undefined || listing.app.category === 'other'
      ? t('shelfFeatured')
      : words(categoryKey(listing.app.category))

  const add = (entry: SourceView, tone: 'clear' | 'list') => (
    <GetButton target={{ kind: 'source', slug: entry.slug, name: entry.name }} label={get('add')} tone={tone} />
  )

  const spotlightCard =
    spotlight === undefined ? null : (
      <SourceSpotlight
        source={spotlight.source}
        href={`/sources/${spotlight.source.slug}`}
        headerUrl={spotlight.headerUrl}
        tint={spotlight.tint}
        line={spotlight.line}
        eyebrow={t('spotlightEyebrow')}
        listings={spotlight.featured}
        addButton={add(spotlight.source, 'clear')}
        priority={feature === undefined}
        {...shared}
      />
    )

  // The page's first card, across it: a story, or the spotlight on a day that has none.
  const lead =
    feature === undefined ? (
      spotlightCard
    ) : (
      <EditorialCard
        variant='today'
        stretch
        priority
        level={2}
        listing={feature.listing}
        eyebrow={t('featureEyebrow', { source: feature.item.sourceName })}
        title={feature.item.title}
        blurb={feature.item.caption}
        image={feature.item.imageUrl}
        tint={tintStyle(feature.tint)}
        href={hrefFor(feature.listing.app.bundleId)}
        action={
          <GetButton target={appTarget(feature.listing, feature.item.sourceSlug)} label={source('get')} tone='clear' />
        }
        labelWords={shared.labelWords}
        revealLabel={shared.revealLabel}
      />
    )

  const isPair = app !== undefined && picks !== undefined
  const pair =
    app === undefined && picks === undefined ? null : (
      <div
        data-slot='today-pair'
        className={cn(
          'grid grid-cols-1 gap-5 tablet:gap-6 desktop:gap-6',
          isPair && 'tablet:grid-cols-2 desktop:grid-cols-2'
        )}
      >
        {app === undefined ? null : (
          <EditorialCard
            variant='today'
            stretch={!isPair}
            priority={lead === null}
            level={2}
            listing={app}
            eyebrow={eyebrowFor(app)}
            href={hrefFor(app.app.bundleId)}
            action={<GetButton target={appTarget(app)} label={source('get')} tone='clear' />}
            labelWords={shared.labelWords}
            revealLabel={shared.revealLabel}
            // As tall as the picks beside it, whose rows it cannot cut.
            className={isPair ? 'h-full min-h-100' : undefined}
          />
        )}
        {picks === undefined ? null : (
          <PicksCard
            eyebrow={picks.source.name}
            title={t('picksFrom', { source: picks.source.name })}
            href={`/sources/${picks.source.slug}`}
            listings={picks.listings}
            sourceSlug={picks.source.slug}
            {...shared}
          />
        )}
      </div>
    )

  // The item that leads the page is not said twice.
  const news = front.news.filter((item) => item.id !== feature?.item.id || item.sourceSlug !== feature.item.sourceSlug)
  const startWith = front.topSources.slice(0, SOURCES_SHOWN)

  return (
    <>
      {lead === null && pair === null ? null : (
        <section
          aria-label={t('shelfFeatured')}
          data-slot='today-cards'
          className='grid grid-cols-1 gap-5 tablet:gap-6 desktop:gap-6'
        >
          {lead}
          {pair}
        </section>
      )}

      {front.newAndUpdated.length === 0 ? null : (
        <section aria-label={t('shelfRecent')} className={BELOW_FOLD}>
          <SectionHeader
            title={t('shelfRecent')}
            href={listHref(CATALOGUE_LIST, { order: 'recent', page: 1 })}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={front.newAndUpdated} label={t('shelfRecent')} {...shared} />
        </section>
      )}

      {feature === undefined || spotlightCard === null ? null : (
        // Room for the card's shadow, which what skips its paint would cut.
        <section aria-label={t('spotlightEyebrow')} className={cn(BELOW_FOLD, '-my-4 py-4')}>
          {spotlightCard}
        </section>
      )}

      {front.popular.length === 0 ? null : (
        <section aria-label={t('shelfPopular')} className={BELOW_FOLD}>
          <SectionHeader
            title={t('shelfPopular')}
            href={listHref(CATALOGUE_LIST, { order: 'sources', page: 1 })}
            linkLabel={t('seeAll')}
            level={2}
          />
          <LockupColumns listings={front.popular} label={t('shelfPopular')} ranked {...shared} />
        </section>
      )}

      {startWith.length === 0 ? null : (
        <section aria-label={t('shelfStart')} className={BELOW_FOLD}>
          <SectionHeader title={t('shelfStart')} href='/sources' linkLabel={t('seeAll')} level={2} />
          <ul aria-label={t('shelfStart')} className='grid sm:grid-cols-2 sm:gap-x-7 lg:grid-cols-3'>
            {startWith.map((entry) => (
              <li key={entry.slug} className='min-w-0'>
                <SourceRow
                  source={entry}
                  href={`/sources/${entry.slug}`}
                  appCountLabel={source('appCount', { count: entry.appCount })}
                  trustLabels={trustLabels}
                  action={add(entry, 'list')}
                  rule
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {news.length === 0 ? null : (
        <section aria-label={t('news')} className={BELOW_FOLD}>
          <SectionHeader title={t('news')} href='/news' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('news')} columns={NEWS_COLUMNS}>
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
    </>
  )
}

const isEmpty = (front: TodayFront): boolean =>
  [front.newAndUpdated, front.popular, front.topSources, front.news].every((shelf) => shelf.length === 0)

/**
 * The front page of the hub (redesign §7.6).
 *
 * Every app on it links to its canonical page rather than to a source's listing of it: one app is one page whoever
 * carries it.
 */
export default async function Home(props: PageProps<'/[locale]/[store]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and the shell §7.2 depends on
  // stops being static. Every page under `[locale]` calls it; a layout's call does not cover a page, because Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const front = await hub().today(store)
  const t = await getTranslations('hub')
  const format = await getFormatter()

  return (
    <HubChrome
      section='today'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={t('today')}
            // The catalogue's day and not the reader's: the page is kept until the next one.
            eyebrow={front.day === null ? undefined : format.dateTime(new Date(front.day), 'day')}
            accessory={<StorePill known={store} />}
          />
        </div>
      }
    >
      <div
        data-slot='front-stack'
        className='mx-auto flex max-w-(--measure) flex-col gap-8 px-(--gutter) pt-1.25 pb-6 lg:pb-8 desktop:gap-10'
      >
        {isEmpty(front) ? <EmptyState title={t('emptyTitle')} body={t('emptyBody')} /> : await Front({ front })}
      </div>
    </HubChrome>
  )
}
