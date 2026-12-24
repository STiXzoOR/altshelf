import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { Flag } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { storesFor } from '@altshelf/constants/stores'
import { AvailableFrom } from '@/components/storefront/available-from'
import { GetButton } from '@/components/storefront/get-flow'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ShareButton } from '@/components/storefront/share-button'
import { hub } from '@/data/hub'
import { repository } from '@/data/repository'
import { publisherText } from '@/i18n/publisher-text'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { HubChrome } from '@/modules/hub/chrome'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { STORE_WORD_KEYS } from '@/modules/shell/store-options'
import { AppDetailView, AppHero } from '@/modules/storefront/app-detail'
import { appTarget, isForStore, resolvedApp } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

/** The clients, in the `app` namespace's words. */
const CLIENT_KEYS = {
  pal: 'clientPal',
  classic: 'clientClassic',
  sidestore: 'clientSidestore',
  feather: 'clientFeather',
  livecontainer: 'clientLivecontainer'
} as const

/** The labels that warn, as the flag each stands for: a reader dismisses the notice of a flag once, on any page. */
const FLAG_OF: Partial<Record<Label, Flag>> = { mature: 'nsfw', tweaked: 'tweaked', jailbreak: 'jailbreak' }

/** The flags in the `notices` namespace's words. */
const FLAG_WORDS = {
  nsfw: 'flagNsfw',
  tweaked: 'flagTweaked',
  jailbreak: 'flagJailbreak'
} as const satisfies Record<Flag, string>

/** The `source` namespace's words for a trust level, for the ribbon's first badge. */
const TRUST_KEYS = {
  official: 'trustOfficial',
  developer: 'trustDeveloper',
  community: 'trustCommunity',
  unverified: 'trustUnverified'
} as const

export async function generateMetadata(props: PageProps<'/[locale]/[store]/apps/[bundleId]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)

  const app = await hub().canonicalApp(idOf(params.bundleId))
  if (app === null) {
    return {}
  }
  const t = await getTranslations('app')

  return pageMetadata({
    title: app.listing.app.name,
    description: app.listing.app.subtitle ?? app.description ?? t('carriedBy', { count: app.carriers.length }),
    canonical: `/apps/${params.bundleId}`
  })
}

/**
 * One app, whoever carries it: the product page (§19.7).
 *
 * The page only the hub can render: the canonical listing's words and artwork in the hero, every source that
 * offers it under Available from, and Get installing from the recommended one. The bundle id is the address and
 * never the text — constraint 11.
 */
export default async function AppPage(props: PageProps<'/[locale]/[store]/apps/[bundleId]'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const bundleId = idOf(params.bundleId)
  const app = await hub().canonicalApp(bundleId)
  if (app === null) {
    notFound()
  }

  const t = await getTranslations('app')
  const words = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')
  const preferences = await getTranslations('settings')
  const get = await getTranslations('get')
  // The reader's store (ADR 0048): Get goes straight to it, or the note stands where it cannot install the app.
  const store = storeOf(params.store)
  const resolved = resolvedApp(app.listing.app, `/apps/${params.bundleId}`, app.carriers)
  const installable = isForStore(resolved, store)
  const unavailable =
    store === 'all' ? null : (
      <span data-slot='unavailable' className='text-body'>
        {t('unavailableOn', { store: preferences(STORE_WORD_KEYS[store]) })}
      </span>
    )

  const format = await getFormatter()

  const healthLabels: HealthLabels = {
    healthy: words('healthHealthy'),
    degraded: words('healthDegraded'),
    unreachable: words('healthUnreachable')
  }

  // The recommended source is the canonical carrier, and its feed is what Get installs from. Every carrier is
  // listed under Available from with its own Get, because the same app from two sources is two downloads.
  const recommended = app.carriers.find((carrier) => carrier.canonical) ?? app.carriers[0]
  // Its own warnings, and not the other copies': their rows say theirs.
  const warnings = (recommended?.labels ?? []).flatMap((label) => FLAG_OF[label] ?? [])
  const warningWords = warnings.map((flag) => notices(FLAG_WORDS[flag]))
  const moreFrom = recommended === undefined ? [] : await repository().listings(recommended.source.slug, store)

  // The publisher's own words, in the reader's language where the feed carries them, tagged with the language
  // they are actually in. §18.4.
  const described = publisherText(app.description, app.localized, 'description', params.locale)

  const meta = [
    t('metaFree'),
    ...storesFor(app.listing.kinds).map((store) => t(CLIENT_KEYS[store])),
    t('carriedBy', { count: app.carriers.length })
  ].join(' · ')

  const href = `/apps/${params.bundleId}`
  return (
    <HubChrome
      section='apps'
      tintStyle={tintStyle(app.listing.app.tint)}
      hero={
        <AppHero
          listing={app.listing}
          meta={meta}
          backHref='/apps'
          actions={
            installable ? (
              <GetButton target={appTarget(app.listing)} resolved={resolved} label={words('get')} tone='header' />
            ) : (
              unavailable
            )
          }
          note={
            !installable
              ? undefined
              : store === 'all'
                ? get('opensInAny')
                : get('opensIn', { store: t(CLIENT_KEYS[store]) })
          }
          barAction={
            installable ? (
              <GetButton target={appTarget(app.listing)} resolved={resolved} label={words('get')} />
            ) : undefined
          }
          share={
            <ShareButton
              tone='tint'
              url={siteUrl(href)}
              title={app.listing.app.name}
              label={t('share')}
              copiedLabel={t('copiedLink')}
            />
          }
        />
      }
    >
      <AppDetailView
        listing={app.listing}
        // §9 binds the hub as well as a source page. What a reader is told is what the copy they get is labelled
        // (ADR 0047): the ribbon's Content badge, with the recommended source's trust before it, and one line under the
        // ribbon that explains them (2026-09-07).
        trustLabel={recommended === undefined ? undefined : words(TRUST_KEYS[recommended.source.trust])}
        contentLabel={warnings.length === 0 ? undefined : warningWords.join(' · ')}
        notices={
          warnings.length === 0 ? undefined : (
            <NoticeGate notices={warnings} dismissLabel={notices('dismiss')}>
              {notices('summaryApp', { labels: format.list(warningWords) })}
            </NoticeGate>
          )
        }
        description={described === undefined ? undefined : { text: described.text, locale: described.locale }}
        latest={app.latest}
        screenshots={app.screenshots}
        versionsHref={`${href}/versions`}
        information={
          recommended === undefined
            ? []
            : [
                {
                  term: t('recommendedSource'),
                  value: recommended.source.name,
                  href: `/sources/${recommended.source.slug}`
                }
              ]
        }
        carriers={
          <AvailableFrom
            carriers={app.carriers}
            heading={t('availableFrom')}
            installLabel={words('get')}
            canonicalLabel={t('recommended')}
            healthLabels={healthLabels}
            labelWords={labelWordsOf(labels)}
            installFor={(carrier) => (
              <GetButton
                target={{ ...appTarget(app.listing, carrier.source.slug), kinds: carrier.kinds }}
                resolved={resolvedApp(app.listing.app, carrier.installHref, [carrier])}
                label={words('get')}
                name={t('getFrom', { name: app.listing.app.name, source: carrier.source.name })}
              />
            )}
          />
        }
        moreFrom={
          recommended === undefined
            ? undefined
            : {
                title: t('moreFrom', { name: recommended.source.name }),
                listings: moreFrom,
                hrefFor: (id) => `/apps/${encodeURIComponent(id)}`
              }
        }
        reportHref={
          recommended === undefined
            ? reportHref(bundleId, '')
            : reportHref(recommended.source.slug, recommended.feedUrl)
        }
        reportLabel={t('report')}
      />
    </HubChrome>
  )
}
