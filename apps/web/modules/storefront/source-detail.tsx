import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { HelpCircleIcon, ShieldCheckIcon, SourceCodeIcon, UserGroupIcon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import type { Listing, Trust } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { canAddSource, storesFor } from '@altshelf/constants/stores'
import { Icon } from '@altshelf/ui/components/icon'
import { AppIcon } from '@/components/storefront/app-icon'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { GetButton } from '@/components/storefront/get-flow'
import { HealthLine } from '@/components/storefront/health-line'
import { Hero } from '@/components/storefront/hero'
import { type InfoEntry, InfoGrid } from '@/components/storefront/info-grid'
import { LabelBadges } from '@/components/storefront/lockup'
import { LockupList } from '@/components/storefront/lockup-list'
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
import { toNewsView } from '@/modules/hub/news-view'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import { appTarget } from '@/modules/storefront/get-links'
import { TRUST_KEYS } from '@/modules/storefront/trust-words'

/**
 * A source's page, in the two halves an app's has: the header, which the chrome renders first inside `main`, and the
 * body under it — the facts, what the source features, its apps, its news, its own words, and who runs it.
 *
 * Every part is the one an app's page uses, with the source's data in it. Who runs a source is said as its reviewer said
 * it, and no more: most have not been reviewed.
 */
interface SourceHeroProps {
  source: SourceDetail
  /** The listings, whose colours lie over the header from its corners. */
  listings: readonly Listing[]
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
  /** How many apps the source has for the reader: the feed's count, or what their store can install (ADR 0043). */
  appCount: number
  /** The reader's store, which is where Add opens when one is chosen. */
  store: StoreFilter
  /** The labels of everything in it. */
  labels: readonly Label[]
  /** The app the card across the page is about, chosen by the page. */
  featured?: Listing | undefined
  news: readonly NewsItem[]
  /** When the catalogue was last indexed, which says what is pinned. */
  now: Date | null
  /** The one line under the ribbon explaining its trust and its labels (§9), built by the page. */
  notices?: React.ReactNode
  /** The page for an app of this source. */
  hrefFor: (bundleId: string) => string
  /** The source's own front, for the See all links. */
  home: string
  /** What is said over the apps, when none has a Get. */
  appsNote?: React.ReactNode
  /** What is said under them, when some were left out. */
  leftOut?: React.ReactNode
  /** What a source with nothing in it shows in place of its shelves. */
  empty: React.ReactNode
  reportHref: string
}

/** How many rows the front shows before See All. Three of three on a desktop. */
const APPS_ON_HOME = 9

/** How many news cards the front shelves before See All. */
const NEWS_ON_HOME = 6

/** One card and the edge of the next on a phone, two on an iPad and three on a desktop. */
const NEWS_COLUMNS = '[grid-auto-columns:min(78vw,320px)] tablet:shelf-cols-2 desktop:shelf-cols-3'

const TRUST_GLYPHS: Readonly<Record<Trust, IconSvgElement>> = {
  official: ShieldCheckIcon,
  developer: SourceCodeIcon,
  community: UserGroupIcon,
  unverified: HelpCircleIcon
}

const LINE_KEYS = {
  official: 'lineOfficial',
  developer: 'lineDeveloper',
  community: 'lineCommunity',
  unverified: 'lineUnverified'
} as const satisfies Readonly<Record<Trust, string>>

const RUN_BY_KEYS = {
  official: 'runByOfficial',
  developer: 'runByDeveloper',
  community: 'runByCommunity',
  unverified: 'runByUnverified'
} as const satisfies Readonly<Record<Trust, string>>

/** The host of an address a browser opens as a page. A feed may say anything here. */
function hostOf(address: string | undefined): string | undefined {
  const url = address === undefined ? null : URL.parse(address)

  return url?.protocol === 'https:' || url?.protocol === 'http:' ? url.hostname : undefined
}

export function SourceHero(props: SourceHeroProps) {
  const t = useTranslations('source')
  const source = props.source
  const back = { href: '/sources', label: t('back') }

  return (
    <>
      <ProductBar
        title={source.name}
        back={back}
        icon={source.sensitive ? undefined : <SourceIcon source={source} />}
        action={props.barAction}
      />
      <Hero
        variant='source'
        title={source.name}
        subtitle={source.subtitle}
        meta={
          <span className='inline-flex items-center gap-1 font-semibold text-white'>
            {source.trust === 'official' ? (
              // The words after it say the same.
              <span data-slot='official-mark' aria-hidden='true'>
                <Icon icon={ShieldCheckIcon} size={15} strokeWidth={2.2} />
              </span>
            ) : null}
            {t(LINE_KEYS[source.trust])}
          </span>
        }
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

  // The last run that failed read nothing, so its own date would say that what is here is newer than it is.
  const readAt = source.health === 'healthy' ? source.lastIndexedAt : source.lastReachedAt
  const read = readAt === undefined ? undefined : new Date(readAt)

  const facts: RibbonItem[] = []
  if (props.appCount > 0) {
    facts.push({ label: t('ribbonApps'), value: format.number(props.appCount), sub: t('onTheShelf') })
  }
  facts.push({
    label: t('ribbonTrust'),
    // The word under it says the same.
    value: <Icon icon={TRUST_GLYPHS[source.trust]} size={22} strokeWidth={2} className='mx-auto my-0.5' />,
    sub: t(TRUST_KEYS[source.trust])
  })
  if (props.news.length > 0) {
    facts.push({
      label: t('ribbonNews'),
      value: format.number(props.news.length),
      sub: t('posts', { count: props.news.length })
    })
  }
  if (source.lastChangedAt !== undefined) {
    const changed = new Date(source.lastChangedAt)
    facts.push({
      label: t('ribbonUpdated'),
      value: format.dateTime(changed, { day: 'numeric', month: 'short' }),
      sub: format.dateTime(changed, { year: 'numeric' })
    })
  }

  // The marketplace is named first only where nothing else opens it, because most of the world does not have it.
  const stores = storesFor([...new Set(props.listings.flatMap((listing) => listing.kinds))]).filter((store) =>
    canAddSource(store, source)
  )
  const first =
    props.store === 'all'
      ? (stores.find((store) => store !== 'pal') ?? stores[0])
      : stores.find((store) => store === props.store)
  if (first !== undefined) {
    const region = first === 'pal' ? t('opensInRegion') : undefined
    const others =
      props.store === 'all' && stores.length > 1 ? t('opensInOthers', { count: stores.length - 1 }) : undefined
    facts.push({ label: t('opensIn'), value: app(STORE_NAME_KEYS[first]), sub: region ?? others })
  }

  const host = hostOf(source.website)
  const information: InfoEntry[] = [
    { term: t('runBy'), value: t(RUN_BY_KEYS[source.trust]) },
    { term: t('ribbonApps'), value: format.number(source.appCount), numeric: true },
    ...(read === undefined ? [] : [{ term: t('lastRead'), value: format.dateTime(read, 'short'), numeric: true }]),
    // The host as the words and the address as published as the link.
    ...(host === undefined || source.website === undefined
      ? []
      : [{ term: t('website'), value: host, href: source.website }])
  ]

  const featured = props.featured

  return (
    <div
      data-slot='source-detail'
      className='mx-auto flex max-w-(--measure) flex-col gap-8 px-(--gutter) pb-8 desktop:gap-10 desktop:pt-6'
    >
      <div data-slot='source-facts' className='flex flex-col gap-4'>
        <Ribbon items={facts} label={app('atAGlance')} />
        <LabelBadges labels={props.labels} labelWords={labelWords} />
        {props.notices}
        <HealthLine
          health={source.health}
          line={read === undefined ? t('unreadYet') : t('unreadSince', { date: format.dateTime(read, 'short') })}
        />
      </div>

      {props.listings.length === 0 ? (
        props.empty
      ) : (
        <>
          {featured === undefined ? null : (
            <EditorialCard
              variant='today'
              stretch
              listing={featured}
              // A section of this page in its own right, at the level Apps and News are at.
              level={2}
              eyebrow={t(source.featuredApps.includes(featured.app.bundleId) ? 'featuredBy' : 'fromSource', {
                name: source.name
              })}
              action={<GetButton target={appTarget(featured, source.slug)} label={t('get')} tone='clear' />}
              labelWords={labelWords}
              href={props.hrefFor(featured.app.bundleId)}
              revealLabel={notices('reveal')}
            />
          )}

          <section aria-label={t('apps')}>
            <SectionHeader
              title={t('apps')}
              level={2}
              {...(props.listings.length > APPS_ON_HOME ? { href: `${props.home}/apps`, linkLabel: t('seeAll') } : {})}
            />
            {props.appsNote === undefined ? null : <div className='mb-2'>{props.appsNote}</div>}
            <LockupList
              listings={props.listings.slice(0, APPS_ON_HOME)}
              label={t('apps')}
              getLabel={t('get')}
              sourceSlug={source.slug}
              labelWords={labelWords}
              revealLabel={notices('reveal')}
              hrefFor={props.hrefFor}
            />
            {props.leftOut}
          </section>
        </>
      )}

      {props.listings.length === 0 || props.news.length === 0 ? null : (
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

      {source.description === undefined ? null : (
        <section aria-label={t('about')}>
          <SectionHeader title={t('about')} level={2} className='mb-1.5' />
          <Text clamp={5} moreLabel={t('more')} moreOf={t('about')} className='max-w-prose'>
            {source.description}
          </Text>
        </section>
      )}

      <section aria-label={t('information')}>
        <SectionHeader title={t('information')} level={2} />
        <InfoGrid entries={information} />
        {/* The one line a client needs typed in, with its copy control. */}
        <div className='mt-4 flex flex-wrap items-center gap-3'>
          <SourceUrlChip
            label={t('feedLabel')}
            url={source.feedUrl}
            copyLabel={t('copyAddress')}
            copiedLabel={t('copied')}
          />
        </div>
      </section>

      <ReportLink href={props.reportHref} label={t('report')} />
    </div>
  )
}
