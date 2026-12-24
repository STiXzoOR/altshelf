import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Key01Icon, UserLock01Icon } from '@hugeicons/core-free-icons'
import type { Listing, Screenshot, StoreId } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import { collapseEntitlements, describePrivacyKey } from '@altshelf/core/permissions'
import { AppIcon } from '@/components/storefront/app-icon'
import { GetButton } from '@/components/storefront/get-flow'
import { Hero } from '@/components/storefront/hero'
import { type InfoEntry, InfoGrid } from '@/components/storefront/info-grid'
import { Lockup } from '@/components/storefront/lockup'
import { type PermissionCard, Permissions } from '@/components/storefront/permissions'
import { ProductBar } from '@/components/storefront/product-bar'
import { ReportLink } from '@/components/storefront/report-link'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { Screenshots } from '@/components/storefront/screenshots'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'
import { WhatsNew } from '@/components/storefront/whats-new'
import type { VersionView } from '@/data/types'
import { formatSize } from '@/i18n/size'
import { categoryKey } from '@/modules/hub/categories'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The product page (§19.7), in two halves: the hero, which the chrome renders first inside `main`, and the body under it — the ribbon, the screenshots, the description, What's
 * New, the carriers a hub page hands in, privacy and permissions, Information, more from the source, the report
 * link.
 *
 * Shared by the canonical app page and a source's page for the same app, which differ only in what the page
 * hands in: the hero's actions (which source Get installs from), the meta line, the carriers, and where "more
 * from" links. The permission keys never reach the screen — `@altshelf/core/permissions` turns an entitlement
 * into a name and a sentence and collapses the ones nobody can explain into a single row (constraint 11).
 */
interface Description {
  text: string
  /** The language the publisher wrote in, when the feed said. */
  locale?: string | undefined
}

interface MoreFrom {
  title: string
  listings: readonly Listing[]
  hrefFor: (bundleId: string) => string
  /** The source whose copies they are, where the page is a source's. */
  sourceSlug?: string | undefined
}

interface AppHeroProps {
  listing: Listing
  /** The line under the subtitle: "Free · AltStore PAL · SideStore · Carried by 3 sources". */
  meta: string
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
  /** The one line under the ribbon explaining its Trust and Content (§9), built by the page; none when nothing needs saying. */
  notices?: React.ReactNode
  /** The recommended source's trust, in words, as the ribbon's first badge. */
  trustLabel?: string | undefined
  /** What the recommended copy is labelled, in words joined by ·, as the ribbon's Content badge. */
  contentLabel?: string | undefined
  description?: Description | undefined
  latest?: VersionView | undefined
  screenshots: readonly Screenshot[]
  entitlements?: readonly string[] | undefined
  privacy?: Readonly<Record<string, string>> | undefined
  versionsHref: string
  /** Entries after the standard ones in Information — the recommended source, on the hub. */
  information?: readonly InfoEntry[] | undefined
  /** The carriers section, on the hub's page. */
  carriers?: React.ReactNode
  moreFrom?: MoreFrom | undefined
  reportHref: string
  reportLabel: string
}

/** The clients, in the `app` namespace's words, so the ribbon and Information say the same. */
const CLIENT_KEYS: Record<StoreId, string> = {
  pal: 'clientPal',
  classic: 'clientClassic',
  sidestore: 'clientSidestore',
  feather: 'clientFeather',
  livecontainer: 'clientLivecontainer'
}

/** How many rows "more from" offers. Two rows of three lockups on a desktop. */
const MORE_FROM = 6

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
        meta={props.meta}
        badge={app.beta === true ? t('beta') : undefined}
        tint={app.tint}
        art={app.iconHealthy === false || app.iconUrl === '' ? undefined : app.iconUrl}
        sensitive={app.sensitive}
        icon={<AppIcon app={app} size='hero' morph revealLabel={notices('reveal')} />}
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
  const storefront = useTranslations('source')
  const labelWords = labelWordsOf(useTranslations('labels'))
  const notices = useTranslations('notices')
  const source = useTranslations('source')
  const format = useFormatter()

  const app = props.listing.app
  const latest = props.latest
  const stores = storesFor(props.listing.kinds)

  const cards: PermissionCard[] = []
  const privacy = Object.entries(props.privacy ?? {})
  if (privacy.length > 0) {
    cards.push({
      icon: UserLock01Icon,
      title: notices('privacyCard'),
      text: notices('privacyCardText', { name: app.name }),
      items: privacy.map((entry) => {
        const described = describePrivacyKey(entry[0], entry[1])
        return { name: described.name, description: described.description }
      })
    })
  }
  const entitlements = collapseEntitlements(props.entitlements ?? [])
  if (entitlements.length > 0) {
    cards.push({
      icon: Key01Icon,
      title: notices('entitlements'),
      text: notices('entitlementsText'),
      items: entitlements.map((entry) => ({ name: entry.name, description: entry.description }))
    })
  }

  // Trust and Content lead, as age and rating do on the product page: badges for what the feed cannot say (§9).
  const facts: RibbonItem[] = [
    ...(props.trustLabel === undefined ? [] : [{ label: source('ribbonTrust'), value: props.trustLabel }]),
    ...(props.contentLabel === undefined ? [] : [{ label: notices('ribbonContent'), value: props.contentLabel }])
  ]
  if (latest?.version !== undefined) {
    facts.push({ label: t('version'), value: latest.version })
  }
  if (latest?.size !== undefined) {
    facts.push({ label: t('size'), value: formatSize(format, latest.size) })
  }
  if (latest?.minOs !== undefined) {
    facts.push({ label: t('requires'), value: t('requiresOs', { version: latest.minOs }) })
  }
  if (latest?.date !== undefined) {
    facts.push({ label: t('updated'), value: format.dateTime(new Date(latest.date), 'short') })
  }
  // Named before the category, as apps.apple.com does: who published an app is what a reader is deciding to
  // trust.
  if (app.developer !== undefined) {
    facts.push({ label: t('developer'), value: app.developer })
  }
  if (app.category !== undefined) {
    facts.push({
      label: t('category'),
      value: t(categoryKey(app.category)),
      href: `/categories/${encodeURIComponent(app.category)}`
    })
  }

  const information: InfoEntry[] = [
    ...(app.developer === undefined ? [] : [{ term: t('developer'), value: app.developer }]),
    ...(latest?.size === undefined ? [] : [{ term: t('size'), value: formatSize(format, latest.size), numeric: true }]),
    ...(app.category === undefined
      ? []
      : [
          {
            term: t('category'),
            value: t(categoryKey(app.category)),
            href: `/categories/${encodeURIComponent(app.category)}`
          }
        ]),
    ...(latest?.minOs === undefined
      ? []
      : [{ term: t('compatibility'), value: t('compatibilityValue', { version: latest.minOs }) }]),
    ...(latest?.version === undefined
      ? []
      : [
          {
            term: t('version'),
            value:
              latest.date === undefined
                ? latest.version
                : `${latest.version} · ${format.dateTime(new Date(latest.date), 'short')}`,
            numeric: true
          }
        ]),
    ...(stores.length === 0
      ? []
      : [{ term: t('availableOn'), value: stores.map((store) => t(CLIENT_KEYS[store])).join(', ') }]),
    ...(props.information ?? [])
  ]

  // The app itself is never among "more from": the source it came from lists it too.
  const moreFrom =
    props.moreFrom === undefined
      ? undefined
      : {
          ...props.moreFrom,
          listings: props.moreFrom.listings.filter((entry) => entry.app.bundleId !== app.bundleId).slice(0, MORE_FROM)
        }

  return (
    <div data-slot='app-detail' className='flex flex-col gap-8 px-(--gutter) pt-3 pb-6 sm:gap-7.5 lg:pb-8'>
      {/* `.inforibbon-shelf-wrapper`: 13px under the hero, 16 above the screenshots, no line — the device line
          under the strip carries the hairline (§20.9) — and under the ribbon, the one line that explains its Trust
          and Content (§9), 16 below it. */}
      {facts.length === 0 && props.notices === undefined ? null : (
        <div data-slot='app-facts' className='flex flex-col gap-4 pt-3.75 pb-4'>
          {facts.length === 0 ? null : <Ribbon items={facts} />}
          {props.notices}
        </div>
      )}

      {props.screenshots.length === 0 ? null : (
        <Screenshots
          screenshots={props.screenshots}
          appName={app.name}
          label={storefront('screenshots')}
          deviceLabels={{ iphone: t('screenshotIphone'), ipad: t('screenshotIpad') }}
          closeLabel={storefront('close')}
          // 13 under the ribbon, as the App Store's screenshots shelf sits: the stack's 30 less 17.
          className='sm:-mt-4.25'
        />
      )}

      {props.description === undefined ? null : (
        <section className='lg:w-2/3'>
          {/* The publisher's own words, clamped rather than truncated: a description is often the only thing
              that says what the app is, and cutting it at five lines with no way back is worse than a control. */}
          <Text
            clamp={5}
            moreLabel={storefront('more')}
            {...(props.description.locale === undefined ? {} : { lang: props.description.locale })}
            className='text-base lg:text-sm lg:leading-relaxed'
          >
            {props.description.text}
          </Text>
        </section>
      )}

      {latest === undefined ? null : (
        <WhatsNew
          title={t('whatsNew')}
          notes={latest.notes}
          versionLabel={t('versionLabel', { version: latest.version })}
          dateLabel={latest.date === undefined ? undefined : format.dateTime(new Date(latest.date), 'short')}
          moreLabel={storefront('more')}
          historyHref={props.versionsHref}
          historyLabel={storefront('versionHistory')}
          emptyLabel={t('whatsNewEmpty')}
        />
      )}

      {props.carriers}

      {cards.length === 0 ? null : (
        <section aria-label={notices('privacy')}>
          <SectionHeader title={notices('privacy')} level={2} />
          <Permissions cards={cards} okLabel={notices('privacyOk')} />
        </section>
      )}

      {information.length === 0 ? null : (
        <section aria-label={t('information')}>
          <SectionHeader title={t('information')} level={2} />
          <InfoGrid entries={information} />
        </section>
      )}

      {moreFrom === undefined || moreFrom.listings.length === 0 ? null : (
        <section data-slot='more-from' aria-label={moreFrom.title}>
          <SectionHeader title={moreFrom.title} level={2} />
          <div className='grid sm:grid-cols-2 sm:gap-x-7 lg:grid-cols-3'>
            {moreFrom.listings.map((entry) => (
              <Lockup
                key={entry.app.bundleId}
                listing={entry}
                size={56}
                rule
                action={<GetButton target={appTarget(entry, moreFrom.sourceSlug)} label={source('get')} />}
                labelWords={labelWords}
                href={moreFrom.hrefFor(entry.app.bundleId)}
                revealLabel={notices('reveal')}
              />
            ))}
          </div>
        </section>
      )}

      <ReportLink href={props.reportHref} label={props.reportLabel} />
    </div>
  )
}
