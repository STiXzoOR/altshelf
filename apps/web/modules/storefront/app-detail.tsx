import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Key01Icon, UserLock01Icon } from '@hugeicons/core-free-icons'
import type { Listing, Screenshot, StoreId } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import { collapseEntitlements, describePrivacyKey } from '@altshelf/core/permissions'
import { AppIcon } from '@/components/storefront/app-icon'
import { AppRow } from '@/components/storefront/app-row'
import { Hero } from '@/components/storefront/hero'
import { type InfoEntry, InfoGrid } from '@/components/storefront/info-grid'
import { type PermissionCard, Permissions } from '@/components/storefront/permissions'
import { ReportLink } from '@/components/storefront/report-link'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { Screenshots } from '@/components/storefront/screenshots'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'
import { WhatsNew } from '@/components/storefront/whats-new'
import type { VersionView } from '@/data/types'
import { formatSize } from '@/i18n/size'
import { categoryKey } from '@/modules/hub/categories'

/**
 * The product page (§19.7), in two halves: the hero, which is the chrome's large title so the nav bar takes the
 * name over when it scrolls away, and the body under it — the ribbon, the screenshots, the description, What's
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
}

interface AppHeroProps {
  listing: Listing
  /** The first screenshot is the artwork behind the hero; without one, the icon is. */
  screenshots: readonly Screenshot[]
  /** The line under the subtitle: "Free · AltStore PAL · SideStore · Carried by 3 sources". */
  meta: string
  /** Get and Share, built by the page that knows which source Get installs from. */
  actions: React.ReactNode
}

interface AppDetailViewProps {
  listing: Listing
  /** A source's notices — flagged, unverified — under the hero and above everything else, as the App Store's. */
  notices?: React.ReactNode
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

/** The three clients, in the `app` namespace's words, so the ribbon and Information say the same. */
const CLIENT_KEYS: Record<StoreId, string> = {
  pal: 'clientPal',
  classic: 'clientClassic',
  sidestore: 'clientSidestore'
}

/** How many rows "more from" offers. Two rows of three lockups on a desktop. */
const MORE_FROM = 6

export function AppHero(props: AppHeroProps) {
  const t = useTranslations('app')
  const notices = useTranslations('notices')
  const app = props.listing.app

  return (
    <Hero
      variant='app'
      title={app.name}
      subtitle={app.subtitle}
      meta={props.meta}
      badge={app.beta === true ? t('beta') : undefined}
      tint={app.tint}
      art={props.screenshots[0]?.url ?? app.iconUrl}
      sensitive={app.sensitive}
      revealLabel={notices('reveal')}
      icon={<AppIcon app={app} size='hero' morph revealLabel={notices('reveal')} />}
      actions={props.actions}
    />
  )
}

export function AppDetailView(props: AppDetailViewProps) {
  const t = useTranslations('app')
  const storefront = useTranslations('source')
  const notices = useTranslations('notices')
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

  const facts: RibbonItem[] = []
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
      href: `/apps?category=${encodeURIComponent(app.category)}`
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
            href: `/apps?category=${encodeURIComponent(app.category)}`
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
    <div data-slot='app-detail' className='flex flex-col gap-8 px-4 pt-3 pb-6 sm:gap-7.5 sm:px-6 lg:px-10 lg:pb-8'>
      {props.notices}

      {/* `.inforibbon-shelf-wrapper`: 13px under the hero, 16 above the screenshots, no line — the device line
          under the strip carries the hairline (§20.9). */}
      {facts.length === 0 ? null : <Ribbon items={facts} className='pt-3.75 pb-4' />}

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
          <div className='grid gap-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-6'>
            {moreFrom.listings.map((entry) => (
              <AppRow
                key={entry.app.bundleId}
                listing={entry}
                label={t('view')}
                betaLabel={t('beta')}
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
