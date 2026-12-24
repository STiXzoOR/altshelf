import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import type { Listing } from '@altshelf/constants/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { GetButton } from '@/components/storefront/get-flow'
import { Hero } from '@/components/storefront/hero'
import { type InfoEntry, InfoGrid } from '@/components/storefront/info-grid'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { NewsCard } from '@/components/storefront/news-card'
import { ProductBar } from '@/components/storefront/product-bar'
import { ReportLink } from '@/components/storefront/report-link'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceIcon } from '@/components/storefront/source-icon'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'
import { Text } from '@/components/storefront/text'
import type { NewsItem, SourceDetail } from '@/data/types'
import { categoryKey } from '@/modules/hub/categories'
import { toNewsView } from '@/modules/hub/news-view'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * A source's page as the product page (§20.9), in the two halves `app-detail` has: the hero, which the
 * chrome renders first inside `main`, and the body under it at the
 * product page's rhythm — the fact ribbon 13 under the hero, the publisher's featured apps as Today cards where the
 * screenshots sit, the description clamped as an app's is, News where What's New is, the apps as the three-row
 * shelf, Information as the grid, the report link.
 *
 * The user's brief on 2026-09-06: "the source view page should be like the app view from the hero down to the last
 * pixel". Every part here is the product page's part with the source's data in it, so the two pages measure the
 * same.
 */
interface SourceHeroProps {
  source: SourceDetail
  /** The listings, whose colours lie over the header from its corners. */
  listings: readonly Listing[]
  /** How many apps the source has for the reader: the feed's count, or what their store can install (ADR 0043). */
  appCount: number
  /** Add on the header, built by the page. */
  actions: React.ReactNode
  /** What Add does, beside it. */
  note?: string | undefined
  /** The same Add for the bar a phone has once the header has gone. */
  barAction: React.ReactNode
  share: React.ReactNode
}

interface SourceDetailViewProps {
  source: SourceDetail
  listings: readonly Listing[]
  /** The same count the hero says, for the ribbon. */
  appCount: number
  /** The reader's store: under one store the ribbon's PAL and Sideload counts say nothing the Apps count does not. */
  store: StoreFilter
  /** What the Featured strip holds, chosen by the page. */
  featured: readonly Listing[]
  news: readonly NewsItem[]
  /** When the catalogue was last indexed, which says what is pinned. */
  now: Date | null
  /** The one line under the ribbon explaining its Trust and Content (§9), built by the page; none when nothing needs saying. */
  notices?: React.ReactNode
  /** The page for an app of this source. */
  hrefFor: (bundleId: string) => string
  /** The source's own front, for the See all links. */
  home: string
  /** What a source with nothing in it shows in place of its shelves. */
  empty: React.ReactNode
  reportHref: string
}

/** How many lockups the front shows before See all. Four rows of three on a desktop, as apps.apple.com's grids. */
const APPS_ON_HOME = 12

/** How many news cards the front shelves before See all. */
const NEWS_ON_HOME = 6

/** Whole cards across the shelf (§19.3): one Today card on a phone, two on a tablet, three on a desktop. */
const FEATURE_COLUMNS = 'shelf-cols-1 sm:shelf-cols-2 lg:shelf-cols-3'

/** Event cards: a fixed 298 below `lg`, as the Apps dump lays them, then three across. */
const NEWS_COLUMNS = '[grid-auto-columns:298px] lg:shelf-cols-3'

export function SourceHero(props: SourceHeroProps) {
  const t = useTranslations('source')
  const source = props.source
  const back = { href: '/sources', label: t('back') }
  const trust = {
    official: t('trustOfficial'),
    developer: t('trustDeveloper'),
    community: t('trustCommunity'),
    unverified: t('trustUnverified')
  }
  const health = { healthy: t('healthHealthy'), degraded: t('healthDegraded'), unreachable: t('healthUnreachable') }

  return (
    <>
      <ProductBar
        title={source.name}
        back={back}
        icon={source.sensitive === true ? undefined : <SourceIcon source={source} />}
        action={props.barAction}
      />
      <Hero
        variant='source'
        title={source.name}
        subtitle={source.subtitle}
        // "Developer · Online · 42 apps", as the product page's "Free · AltStore PAL · Carried by 3 sources".
        meta={[trust[source.trust], health[source.health], t('appCount', { count: props.appCount })].join(' · ')}
        tint={source.tint}
        art={source.iconHealthy === false || source.iconUrl === '' ? undefined : source.iconUrl}
        colours={props.listings.flatMap((listing) => listing.app.tint ?? [])}
        sensitive={source.sensitive}
        icon={<SourceIcon source={source} size='hero' className='size-32 tablet:size-40 desktop:size-48.5' />}
        actions={props.actions}
        note={props.note}
        share={props.share}
        back={back}
      />
    </>
  )
}

export function SourceDetailView(props: SourceDetailViewProps) {
  const t = useTranslations('source')
  const app = useTranslations('app')
  const labelWords = labelWordsOf(useTranslations('labels'))
  const notices = useTranslations('notices')
  const format = useFormatter()
  const source = props.source

  const trust = {
    official: t('trustOfficial'),
    developer: t('trustDeveloper'),
    community: t('trustCommunity'),
    unverified: t('trustUnverified')
  }
  const health = { healthy: t('healthHealthy'), degraded: t('healthDegraded'), unreachable: t('healthUnreachable') }

  const pal = props.listings.filter((listing) => listing.kinds.includes('pal')).length
  const sideload = props.listings.filter((listing) => listing.kinds.includes('ipa')).length
  const read = source.lastIndexedAt === undefined ? undefined : new Date(source.lastIndexedAt)

  // Trust leads, as age does on the product page, and Content follows when a reviewer flagged the source: the facts
  // a reader cannot learn from the feed, as badges in the ribbon (spec §9, 2026-09-07).
  const flagWords = { nsfw: notices('flagNsfw'), tweaked: notices('flagTweaked'), jailbreak: notices('flagJailbreak') }
  const facts: RibbonItem[] = [{ label: t('ribbonTrust'), value: trust[source.trust] }]
  if (source.flags.length > 0) {
    facts.push({ label: notices('ribbonContent'), value: source.flags.map((flag) => flagWords[flag]).join(' · ') })
  }
  if (props.appCount > 0) {
    facts.push({ label: t('ribbonApps'), value: format.number(props.appCount) })
  }
  if (props.store === 'all' && pal > 0) {
    facts.push({ label: t('ribbonPal'), value: format.number(pal) })
  }
  if (props.store === 'all' && sideload > 0) {
    facts.push({ label: t('ribbonSideload'), value: format.number(sideload) })
  }
  if (props.news.length > 0) {
    facts.push({ label: t('ribbonNews'), value: format.number(props.news.length) })
  }
  if (read !== undefined) {
    // A word or two in the value and the rest in the sub line, as the App Store's own ribbon does: "5 September
    // 2026" as one value filled a phone's ribbon and was cut mid-word at the column's edge.
    facts.push({
      label: t('ribbonUpdated'),
      value: format.dateTime(read, { day: 'numeric', month: 'short' }),
      sub: format.dateTime(read, { year: 'numeric' })
    })
  }

  const information: InfoEntry[] = []
  if (source.website !== undefined) {
    // The host as the words and the address as published as the link, as the product page links its developer.
    information.push({ term: t('website'), value: new URL(source.website).hostname, href: source.website })
  }
  information.push({ term: t('infoTrust'), value: trust[source.trust] })
  information.push({ term: t('infoHealth'), value: health[source.health] })
  if (read !== undefined) {
    information.push({ term: t('ribbonUpdated'), value: format.dateTime(read, 'short'), numeric: true })
  }
  information.push({ term: t('ribbonApps'), value: t('appCount', { count: source.appCount }), numeric: true })

  const eyebrowFor = (listing: Listing): string =>
    listing.app.category === undefined || listing.app.category === 'other'
      ? t('featured')
      : app(categoryKey(listing.app.category))

  return (
    <div
      data-slot='source-detail'
      className='mx-auto flex max-w-(--measure) flex-col gap-8 px-(--gutter) pt-3 pb-6 sm:gap-7.5 lg:pb-8'
    >
      {/* `.inforibbon-shelf-wrapper`: 13px under the hero, 16 above the strip, no line (§20.9) — and under the
          ribbon, the one line that explains its Trust and Content (§9), 16 below it. */}
      <div data-slot='source-facts' className='flex flex-col gap-4 pt-3.75 pb-4'>
        <Ribbon items={facts} />
        {props.notices}
      </div>

      {props.listings.length === 0 ? (
        props.empty
      ) : (
        <>
          {/* Where the product page's screenshots sit, 13 under the ribbon: the publisher's featured apps as Today
              cards, which is what a source has to show off. */}
          {props.featured.length === 0 ? null : (
            <section data-slot='source-featured' aria-label={t('featured')} className='sm:-mt-4.25'>
              <Shelf label={t('featured')} columns={FEATURE_COLUMNS}>
                {props.featured.map((listing) => (
                  <div key={listing.app.bundleId}>
                    <EditorialCard
                      variant='today'
                      listing={listing}
                      // A featured app is a section of this page in its own right, at the level News and Apps sit
                      // at; a level under the hero's h1 with nothing at 2 above it is a hole in the outline.
                      level={2}
                      eyebrow={eyebrowFor(listing)}
                      action={<GetButton target={appTarget(listing, source.slug)} label={t('get')} tone='clear' />}
                      labelWords={labelWords}
                      href={props.hrefFor(listing.app.bundleId)}
                      revealLabel={notices('reveal')}
                    />
                  </div>
                ))}
              </Shelf>
            </section>
          )}

          {source.description === undefined ? null : (
            <section data-slot='source-description' className='lg:w-2/3'>
              {/* The publisher's own words, clamped rather than truncated, as the product page's description is. */}
              <Text clamp={5} moreLabel={t('more')} className='text-base lg:text-sm lg:leading-relaxed'>
                {source.description}
              </Text>
            </section>
          )}

          {props.news.length === 0 ? null : (
            <section aria-label={t('news')}>
              <SectionHeader title={t('news')} href={`${props.home}/news`} linkLabel={t('seeAll')} level={2} />
              <Shelf label={t('news')} columns={NEWS_COLUMNS}>
                {props.news.slice(0, NEWS_ON_HOME).map((item) => {
                  const named = props.listings.find((listing) => listing.app.bundleId === item.bundleId)
                  return (
                    <div key={item.id}>
                      <NewsCard
                        item={toNewsView(format, item, { pinned: t('newsPinned'), now: props.now })}
                        level={3}
                        icon={
                          item.imageUrl !== undefined ? undefined : named === undefined ? (
                            <SourceIcon source={source} size='hero' />
                          ) : (
                            <AppIcon app={named.app} size='hero' revealLabel={notices('reveal')} />
                          )
                        }
                      />
                    </div>
                  )
                })}
              </Shelf>
            </section>
          )}

          <section aria-label={t('apps')}>
            <SectionHeader title={t('apps')} href={`${props.home}/apps`} linkLabel={t('seeAll')} level={2} />
            <LockupColumns
              listings={props.listings.slice(0, APPS_ON_HOME)}
              label={t('apps')}
              getLabel={t('get')}
              sourceSlug={source.slug}
              labelWords={labelWords}
              revealLabel={notices('reveal')}
              hrefFor={props.hrefFor}
            />
          </section>
        </>
      )}

      <section aria-label={t('information')}>
        <SectionHeader title={t('information')} level={2} />
        {/* The feed address leads the section with its copy control: the one line a client needs typed in. */}
        <div className='mb-6 flex flex-wrap items-center gap-3'>
          <SourceUrlChip
            label={t('feedLabel')}
            url={source.feedUrl}
            copyLabel={t('copyAddress')}
            copiedLabel={t('copied')}
          />
        </div>
        <InfoGrid entries={information} />
      </section>

      <ReportLink href={props.reportHref} label={t('report')} />
    </div>
  )
}
