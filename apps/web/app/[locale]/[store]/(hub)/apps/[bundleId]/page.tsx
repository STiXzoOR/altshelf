import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { storesFor } from '@altshelf/constants/stores'
import { JsonLd } from '@/components/json-ld'
import { AvailableFrom } from '@/components/storefront/available-from'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ShareButton } from '@/components/storefront/share-button'
import { hub } from '@/data/hub'
import { repository } from '@/data/repository'
import { publisherText } from '@/i18n/publisher-text'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { HubChrome } from '@/modules/hub/chrome'
import { breadcrumbs, softwareApplication } from '@/modules/seo/structured-data'
import { appTrail } from '@/modules/seo/trails'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { STORE_WORD_KEYS } from '@/modules/shell/store-options'
import { AppDetailView, AppHero } from '@/modules/storefront/app-detail'
import { InstallActions } from '@/modules/storefront/install-actions'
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
    canonical: `/apps/${encodeURIComponent(app.listing.app.bundleId)}`,
    isMature: app.listing.app.sensitive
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
  // The reader's store (ADR 0048): Get is that store's own link, or the note where the store cannot install the app.
  const store = storeOf(params.store)
  const installable = store === 'all' || storesFor(app.listing.kinds).includes(store)
  const unavailable =
    store === 'all' ? null : (
      <span data-slot='unavailable' className='text-body'>
        {t('unavailableOn', { store: preferences(STORE_WORD_KEYS[store]) })}
      </span>
    )

  /** The flags in the `notices` namespace's words, keyed by the flag `CONTEXT.md` fixes. */
  const flagKeys: Record<string, string> = { nsfw: 'flagNsfw', tweaked: 'flagTweaked', jailbreak: 'flagJailbreak' }
  const flagWords = app.flags.map((flag) => notices(flagKeys[flag] ?? flag))
  const format = await getFormatter()

  const healthLabels: HealthLabels = {
    healthy: words('healthHealthy'),
    degraded: words('healthDegraded'),
    unreachable: words('healthUnreachable')
  }

  // The recommended source is the canonical carrier, and its feed is what Get installs from. Every carrier is
  // listed under Available from with its own Get, because the same app from two sources is two downloads.
  const recommended = app.carriers.find((carrier) => carrier.canonical) ?? app.carriers[0]
  const [moreFrom, now] = await Promise.all([
    recommended === undefined ? [] : repository().listings(recommended.source.slug, store),
    hub().instant()
  ])

  // The publisher's own words, in the reader's language where the feed carries them, tagged with the language
  // they are actually in. §18.4.
  const described = publisherText(app.description, app.localized, 'description', params.locale)

  const meta = [
    t('metaFree'),
    ...storesFor(app.listing.kinds).map((store) => t(CLIENT_KEYS[store])),
    t('carriedBy', { count: app.carriers.length })
  ].join(' · ')

  const href = `/apps/${params.bundleId}`
  const installTitle = words('installApp', { name: app.listing.app.name })
  /** What Get hands over, on the header and on the bar a phone has once the header has gone. */
  const get =
    recommended === undefined
      ? null
      : {
          feedUrl: recommended.feedUrl,
          downloadUrl: recommended.downloadUrl,
          label: words('get'),
          title: installTitle,
          store
        }

  return (
    <HubChrome
      section='apps'
      tintStyle={tintStyle(app.listing.app.tint)}
      hero={
        <AppHero
          listing={app.listing}
          meta={meta}
          backHref='/apps'
          actions={get === null ? null : installable ? <InstallActions {...get} tone='tint' /> : unavailable}
          barAction={get === null || !installable ? undefined : <InstallActions {...get} />}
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
        // §9 binds the hub as well as a source page. The flags are the union of the carrying sources', which is
        // what the catalogue row already stores: an app is as flagged as the most flagged source offering it. They
        // are the ribbon's Content badge, with the recommended source's trust before it, and one line under the
        // ribbon explains them (2026-09-07).
        trustLabel={recommended === undefined ? undefined : words(TRUST_KEYS[recommended.source.trust])}
        contentLabel={app.flags.length === 0 ? undefined : flagWords.join(' · ')}
        notices={
          app.flags.length === 0 ? undefined : (
            <NoticeGate notices={app.flags} dismissLabel={notices('dismiss')}>
              {notices('summaryApp', { labels: format.list(flagWords) })}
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
            installFor={(carrier) =>
              installable ? (
                <InstallActions
                  feedUrl={carrier.feedUrl}
                  downloadUrl={carrier.downloadUrl}
                  label={words('get')}
                  title={installTitle}
                  store={store}
                />
              ) : (
                unavailable
              )
            }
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
      <JsonLd
        data={[
          softwareApplication({
            path: href,
            name: app.listing.app.name,
            description: described?.text ?? app.listing.app.subtitle,
            iconUrl: app.listing.app.iconUrl,
            category: app.category,
            developer: app.listing.app.developer,
            latest: app.latest,
            labels: app.listing.app.labels,
            now
          }),
          breadcrumbs(await appTrail(app, href))
        ]}
      />
    </HubChrome>
  )
}
