import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import type { Listing, Screenshot, SourceView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { storesFor } from '@altshelf/constants/stores'
import { AppIcon } from '@/components/storefront/app-icon'
import { HealthLine } from '@/components/storefront/health-line'
import { Hero } from '@/components/storefront/hero'
import { type InfoEntry, InfoGrid } from '@/components/storefront/info-grid'
import { IntentLink } from '@/components/storefront/intent-link'
import { LabelBadges } from '@/components/storefront/lockup'
import { LockupList } from '@/components/storefront/lockup-list'
import { ProductBar } from '@/components/storefront/product-bar'
import { ReportLink } from '@/components/storefront/report-link'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { Screenshots } from '@/components/storefront/screenshots'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'
import { OfficialMark } from '@/components/storefront/trust-badge'
import { WhatsNew } from '@/components/storefront/whats-new'
import type { VersionView } from '@/data/types'
import { formatSize, splitSize } from '@/i18n/size'
import { categoryHref, categoryKey } from '@/modules/hub/categories'
import { labelWordsOf } from '@/modules/shell/labels'
import { shelfWordsOf } from '@/modules/shell/shelf-words'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import { permissionsOf } from '@/modules/storefront/permission-words'
import { TRUST_KEYS } from '@/modules/storefront/trust-words'
import { VersionHistory } from '@/modules/storefront/version-history'

/**
 * An app's page, in two halves: the header, which the chrome renders first inside `main`, and the body under it.
 *
 * Shared by the canonical app page and a source's page for the same app, which differ only in what the page hands in:
 * the source whose copy it shows, the header's actions, the other sources, and where "More from" links. What is said
 * about a copy is said about that one and no other (ADR 0047).
 * What an app may ask its reader for is named in words. The keys, and what the system grants it, are not said at all.
 */
interface Description {
  text: string
  /** The language the publisher wrote in, when the feed said. */
  locale?: string | undefined
}

/** A list of other apps at the page's foot. */
interface MoreApps {
  title: string
  /** Where the whole list is. */
  href: string
  listings: readonly Listing[]
  hrefFor: (bundleId: string) => string
  /** The source whose copies they are, where the page is a source's. */
  sourceSlug?: string | undefined
}

interface AppHeroProps {
  listing: Listing
  /** The source whose copy Get takes. */
  source?: SourceView | undefined
  /** Get on the header, or why there is none, built by the page that knows which source it installs from. */
  actions: React.ReactNode
  /** What Get opens, beside it. */
  note?: string | undefined
  /** The same Get for the bar a phone has once the header has gone. */
  barAction?: React.ReactNode
  share: React.ReactNode
  /** The page above this one. */
  backHref: string
}

interface AppDetailViewProps {
  listing: Listing
  /** The source whose copy it is. */
  source?: SourceView | undefined
  /** When that source was last read, as an ISO instant, where it no longer can be. */
  lastReachedAt?: string | undefined
  labels: readonly Label[]
  isEmulator?: boolean | undefined
  /** The one line under the labels explaining them (§9), built by the page; none when nothing needs saying. */
  notices?: React.ReactNode
  description?: Description | undefined
  latest?: VersionView | undefined
  versionCount: number
  screenshots: readonly Screenshot[]
  privacy: Readonly<Record<string, string>>
  /** This page's address, which its version history is under. */
  href: string
  /** Set on a source's page, whose history is that source's own. */
  historySource?: string | undefined
  /** The sources that carry it, on the hub's page. */
  carriers?: React.ReactNode
  more: readonly MoreApps[]
  reportHref: string
}

/** How many rows a list of other apps offers. Two rows of three on a desktop. */
const MORE_APPS = 6

interface BylineProps {
  source: SourceView
  developer?: string | undefined
}

/**
 * Whose copy it is, and who made the app. The dot is held to what stands before it by spaces that do not break, so where
 * a phone breaks the line the second one begins with the name.
 */
function Byline(props: BylineProps) {
  const words = useTranslations('source')
  const source = props.source
  const developer = props.developer === source.name ? undefined : props.developer

  return (
    <p className='wrap-anywhere'>
      <IntentLink
        href={`/sources/${source.slug}`}
        className='relative rounded-xs font-semibold text-white outline-none after:absolute after:-inset-x-1 after:-inset-y-3.5 hover:underline focus-visible:ring-2 focus-visible:ring-white'
      >
        {source.name}
      </IntentLink>
      {source.trust === 'official' ? (
        <>
          {'\u00A0'}
          <OfficialMark label={words('trustOfficial')} className='text-white' />
        </>
      ) : null}
      {developer === undefined ? null : (
        <>
          <span className='whitespace-nowrap'>{'\u00A0·'}</span> {developer}
        </>
      )}
    </p>
  )
}

export function AppHero(props: AppHeroProps) {
  const t = useTranslations('app')
  const notices = useTranslations('notices')
  const app = props.listing.app
  const back = { href: props.backHref, label: t('back') }

  return (
    <>
      <ProductBar
        title={app.name}
        back={back}
        icon={app.sensitive === true ? undefined : <AppIcon app={app} size='card' className='size-8' />}
        action={props.barAction}
      />
      <Hero
        variant='app'
        title={app.name}
        subtitle={app.subtitle}
        meta={props.source === undefined ? app.developer : <Byline source={props.source} developer={app.developer} />}
        tint={app.tint}
        art={app.iconHealthy === false || app.iconUrl === '' ? undefined : app.iconUrl}
        sensitive={app.sensitive}
        icon={<AppIcon app={app} size='hero' revealLabel={notices('reveal')} />}
        actions={props.actions}
        note={props.note}
        share={props.share}
        back={back}
      />
    </>
  )
}

export function AppDetailView(props: AppDetailViewProps) {
  const t = useTranslations('app')
  const words = useTranslations('source')
  const labelWords = labelWordsOf(useTranslations('labels'))
  const shelfWords = shelfWordsOf(useTranslations('hub'))
  const notices = useTranslations('notices')
  const format = useFormatter()

  const app = props.listing.app
  const latest = props.latest
  const source = props.source
  const stores = storesFor(props.listing.kinds)
  const size = latest?.size === undefined ? undefined : formatSize(format, latest.size)
  const released = latest?.date === undefined ? undefined : format.dateTime(new Date(latest.date), 'short')

  const permissions = permissionsOf(props.privacy, useTranslations('permissions'))

  /** Under the category: what kind of game, or else how it gets onto a device. */
  const way =
    props.isEmulator === true
      ? t('emulator')
      : stores.length === 0
        ? undefined
        : stores.length === 1
          ? t(STORE_NAME_KEYS[stores[0]!])
          : t('sideloaded')

  const facts: RibbonItem[] = []
  if (source !== undefined) {
    facts.push({ label: t('source'), value: source.name, sub: words(TRUST_KEYS[source.trust]) })
  }
  if (latest !== undefined) {
    facts.push({
      label: t('version'),
      value: latest.version,
      ...(latest.date === undefined ? {} : { sub: format.dateTime(new Date(latest.date), 'brief') })
    })
  }
  if (size !== undefined) {
    const parts = splitSize(size)
    facts.push({ label: t('size'), value: parts.figure, sub: parts.unit })
  }
  if (latest?.minOs !== undefined) {
    facts.push({ label: t('requires'), value: t('requiresOs', { version: latest.minOs }), sub: t('orLater') })
  }
  if (app.category !== undefined) {
    facts.push({
      label: t('category'),
      value: t(categoryKey(app.category)),
      sub: way,
      href: categoryHref(app.category)
    })
  }

  const information: InfoEntry[] = [
    ...(app.developer === undefined ? [] : [{ term: t('developer'), value: app.developer }]),
    ...(source === undefined ? [] : [{ term: t('source'), value: source.name, href: `/sources/${source.slug}` }]),
    ...(size === undefined ? [] : [{ term: t('size'), value: size, numeric: true }]),
    ...(app.category === undefined
      ? []
      : [{ term: t('category'), value: t(categoryKey(app.category)), href: categoryHref(app.category) }]),
    ...(latest?.minOs === undefined
      ? []
      : [{ term: t('compatibility'), value: t('compatibilityValue', { version: latest.minOs }) }]),
    ...(stores.length === 0
      ? []
      : [
          {
            term: t('installsWith'),
            value: format.list(
              stores.map((store) => t(STORE_NAME_KEYS[store])),
              'row'
            )
          }
        ]),
    ...(permissions.length === 0 ? [] : [{ term: t('mayAskFor'), value: format.list(permissions, 'row') }])
  ]

  // The app itself is never among the others: its own source lists it too. A beta comes after what is finished.
  const more = props.more
    .map((list) => {
      const others = list.listings
        .filter((entry) => entry.app.bundleId !== app.bundleId)
        .toSorted((left, right) => Number(left.app.beta === true) - Number(right.app.beta === true))
      return { ...list, listings: others.slice(0, MORE_APPS), hasMore: others.length > MORE_APPS }
    })
    .filter((list) => list.listings.length > 0)

  return (
    <div
      data-slot='app-detail'
      className='mx-auto flex max-w-(--measure) flex-col gap-8 px-(--gutter) pb-8 desktop:gap-10 desktop:pt-6'
    >
      <div data-slot='app-facts' className='flex flex-col gap-4'>
        <Ribbon items={facts} label={t('atAGlance')} />
        <LabelBadges labels={props.labels} labelWords={labelWords} />
        {props.notices}
        {source === undefined ? null : (
          <HealthLine
            health={source.health}
            line={
              props.lastReachedAt === undefined
                ? t('sourceUnreadYet', { name: source.name })
                : t('sourceUnreadSince', {
                    name: source.name,
                    date: format.dateTime(new Date(props.lastReachedAt), 'short')
                  })
            }
          />
        )}
      </div>

      <Screenshots
        screenshots={props.screenshots}
        title={t('preview')}
        names={props.screenshots.map((_, index) => t('screenshotName', { name: app.name, position: index + 1 }))}
        closeLabel={words('close')}
        shelfWords={shelfWords}
        sensitive={app.sensitive}
        revealLabel={notices('reveal')}
      />

      {latest === undefined && props.description === undefined ? null : (
        <div className='grid gap-8 desktop:grid-cols-2 desktop:gap-12'>
          {latest === undefined ? null : (
            <WhatsNew
              title={t('whatsNew')}
              notes={latest.notes}
              versionLabel={t('versionLabel', { version: latest.version })}
              dateLabel={released}
              moreLabel={words('more')}
              history={
                props.versionCount < 2 ? undefined : (
                  <VersionHistory
                    href={`${props.href}/versions`}
                    section={t('whatsNew')}
                    app={app.bundleId}
                    sourceSlug={props.historySource}
                    description={source === undefined ? app.name : `${app.name} · ${source.name}`}
                  />
                )
              }
              emptyLabel={t('whatsNewEmpty')}
            />
          )}
          {props.description === undefined ? null : (
            <section data-slot='about' aria-label={words('about')} className='min-w-0'>
              <SectionHeader title={words('about')} level={2} className='mb-1.5' />
              {/* The publisher's own words, folded rather than cut: they are often the only thing that says what the
                  app is. */}
              <Text
                clamp={5}
                moreLabel={words('more')}
                moreOf={words('about')}
                {...(props.description.locale === undefined ? {} : { lang: props.description.locale })}
              >
                {props.description.text}
              </Text>
            </section>
          )}
        </div>
      )}

      {props.carriers}

      {information.length === 0 ? null : (
        <section aria-label={t('information')}>
          <SectionHeader title={t('information')} level={2} />
          <InfoGrid entries={information} />
        </section>
      )}

      {more.map((list) => (
        <section key={list.href} data-slot='more-from' aria-label={list.title}>
          <SectionHeader
            title={list.title}
            level={2}
            {...(list.hasMore ? { href: list.href, linkLabel: words('seeAll') } : {})}
          />
          <LockupList
            listings={list.listings}
            label={list.title}
            getLabel={words('get')}
            sourceSlug={list.sourceSlug}
            labelWords={labelWords}
            hrefFor={list.hrefFor}
            revealLabel={notices('reveal')}
          />
        </section>
      ))}

      <ReportLink href={props.reportHref} label={t('report')} />
    </div>
  )
}
