import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { Flag } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { JsonLd } from '@/components/json-ld'
import { AvailableFrom } from '@/components/storefront/available-from'
import { CopyLinkButton } from '@/components/storefront/copy-link-button'
import { GetButton } from '@/components/storefront/get-flow'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { hub } from '@/data/hub'
import { repository } from '@/data/repository'
import { publisherText } from '@/i18n/publisher-text'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { canonicalTarget } from '@/modules/hub/canonical-target'
import { HubChrome } from '@/modules/hub/chrome'
import { breadcrumbs, softwareApplication } from '@/modules/seo/structured-data'
import { appTrail } from '@/modules/seo/trails'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { appTab, EMULATORS_HREF, tabHref } from '@/modules/shell/tabs'
import { AppDetailView, AppHero } from '@/modules/storefront/app-detail'
import { getActions } from '@/modules/storefront/get-actions'
import { appTarget, resolvedApp } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'
import { healthLabelsOf, trustLabelsOf } from '@/modules/storefront/trust-words'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

/** The labels that warn, as the flag each stands for: a reader dismisses the notice of a flag once, on any page. */
const FLAG_OF: Partial<Record<Label, Flag>> = { mature: 'nsfw', tweaked: 'tweaked', jailbreak: 'jailbreak' }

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
 * The page only the hub can render: the canonical listing's words and artwork in the header, the sources that offer it
 * under Available from, and Get installing from the recommended one. The bundle id is the address and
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
  const notices = await getTranslations('notices')
  const panel = await getTranslations('get')
  // The reader's store (ADR 0048).
  const store = storeOf(params.store)
  const resolved = resolvedApp(app.listing.app, `/apps/${params.bundleId}`, app.carriers)
  const get = await getActions({ target: canonicalTarget(app), resolved, store })
  const format = await getFormatter()

  // The recommended source is the canonical carrier, and its feed is what Get installs from. The others are behind a row
  // under Available from, each with its own Get, because the same app from two sources is two downloads.
  const recommended = app.carriers.find((carrier) => carrier.canonical) ?? app.carriers[0]
  // The recommended copy's, and not the other copies': their rows say theirs.
  const own = app.listing.app.labels
  const warnings = own.flatMap((label) => FLAG_OF[label] ?? [])
  const labelWords = labelWordsOf(await getTranslations('labels'))
  const warningWords = own.filter((label) => FLAG_OF[label] !== undefined).map((label) => labelWords[label])
  const [moreFrom, emulators, now] = await Promise.all([
    recommended === undefined ? [] : repository().listings(recommended.source.slug, store),
    // One more than are shown, because this app may be one of them, and another to know that there are more.
    app.isEmulator ? hub().emulators(store, 8) : [],
    hub().instant()
  ])

  // The publisher's own words, in the reader's language where the feed carries them, tagged with the language
  // they are actually in. §18.4.
  const described = publisherText(app.description, app.localized, 'description', params.locale)

  const href = `/apps/${params.bundleId}`
  return (
    <HubChrome
      section={appTab(app)}
      tintStyle={tintStyle(app.listing.app.tint)}
      hero={
        <AppHero
          listing={app.listing}
          source={recommended?.source}
          backHref={tabHref(appTab(app))}
          actions={get.actions}
          note={get.note}
          barAction={get.barAction}
          share={<CopyLinkButton url={siteUrl(href)} label={panel('copyLink')} copiedLabel={panel('copied')} />}
        />
      }
    >
      <AppDetailView
        listing={app.listing}
        source={recommended?.source}
        lastReachedAt={app.lastReachedAt}
        // What a reader is told is what the copy they get is labelled (ADR 0047), with one line that explains the ones
        // that warn.
        labels={own}
        isEmulator={app.isEmulator}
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
        versionCount={app.versionCount}
        privacy={app.privacy}
        href={href}
        carriers={
          <AvailableFrom
            carriers={app.carriers}
            words={{
              heading: t('availableFrom'),
              recommended: t('recommended'),
              others: t('otherCarriers', { count: app.carriers.length - 1 }),
              title: t('carriersTitle', { name: app.listing.app.name, count: app.carriers.length }),
              description: t('carriersLine'),
              why: t('whyRecommended', { name: app.listing.app.name }),
              close: words('close')
            }}
            trustLabels={trustLabelsOf(words)}
            healthLabels={healthLabelsOf(words)}
            labelWords={labelWords}
            versionLabel={(version) => t('versionLabel', { version })}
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
        more={[
          ...(recommended === undefined
            ? []
            : [
                {
                  title: t('moreFrom', { name: recommended.source.name }),
                  href: `/sources/${recommended.source.slug}/apps`,
                  listings: moreFrom,
                  hrefFor
                }
              ]),
          { title: t('moreEmulators'), href: EMULATORS_HREF, listings: emulators, hrefFor }
        ]}
        reportHref={
          recommended === undefined
            ? reportHref(bundleId, '')
            : reportHref(recommended.source.slug, recommended.feedUrl)
        }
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
          breadcrumbs(params.locale, await appTrail(app, href))
        ]}
      />
    </HubChrome>
  )
}
