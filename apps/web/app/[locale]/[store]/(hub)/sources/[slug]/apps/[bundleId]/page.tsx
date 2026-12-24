import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { storesFor } from '@altshelf/constants/stores'
import { JsonLd } from '@/components/json-ld'
import { ShareButton } from '@/components/storefront/share-button'
import { repository } from '@/data/repository'
import { publisherText } from '@/i18n/publisher-text'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { breadcrumbs, softwareApplication } from '@/modules/seo/structured-data'
import { sourceAppTrail } from '@/modules/seo/trails'
import { storeOf } from '@/modules/shell/store-cookie'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import { AppDetailView, AppHero } from '@/modules/storefront/app-detail'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { getActions } from '@/modules/storefront/get-actions'
import { appTarget, resolvedApp } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(
  props: PageProps<'/[locale]/[store]/sources/[slug]/apps/[bundleId]'>
): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const catalog = repository()
  const [source, detail] = await Promise.all([
    catalog.source(params.slug),
    catalog.app(params.slug, idOf(params.bundleId))
  ])
  if (source === null || detail === null) {
    return {}
  }

  const t = await getTranslations('source')
  const names = { app: detail.listing.app.name, name: source.name }

  return pageMetadata({
    title: t('metaAppTitle', names),
    description: detail.listing.app.subtitle ?? detail.description ?? t('metaApp', names),
    canonical: `/sources/${source.slug}/apps/${encodeURIComponent(detail.listing.app.bundleId)}`,
    isMature: source.sensitive || detail.listing.app.sensitive
  })
}

/**
 * One app as one source offers it: the product page (§19.7), with Get installing from this source, and more from this source's other listings.
 */
export default async function AppPage(props: PageProps<'/[locale]/[store]/sources/[slug]/apps/[bundleId]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const catalog = repository()
  const bundleId = idOf(params.bundleId)
  const store = storeOf(params.store)
  const [source, detail, listings, now] = await Promise.all([
    catalog.source(params.slug),
    catalog.app(params.slug, bundleId),
    catalog.listings(params.slug, store),
    catalog.instant()
  ])
  if (source === null || detail === null) {
    notFound()
  }

  const t = await getTranslations('app')
  const words = await getTranslations('source')
  const described = publisherText(detail.description, detail.localized, 'description', params.locale)
  const meta = [t('metaFree'), ...storesFor(detail.listing.kinds).map((store) => t(STORE_NAME_KEYS[store]))].join(' · ')
  const href = `/sources/${source.slug}/apps/${params.bundleId}`

  // This source's copy and no other's.
  const target = appTarget(detail.listing, source.slug)
  const resolved = resolvedApp(detail.listing.app, href, [
    {
      source,
      canonical: true,
      labels: detail.listing.app.labels,
      kinds: detail.listing.kinds,
      installHref: href,
      feedUrl: source.feedUrl,
      ...(detail.latest === undefined ? {} : { version: detail.latest.version }),
      ...(detail.latest?.downloadUrl === undefined ? {} : { downloadUrl: detail.latest.downloadUrl }),
      ...(detail.latest?.size === undefined ? {} : { size: detail.latest.size })
    }
  ])
  const get = await getActions({ target, resolved, store })

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={store === 'all' ? source.appCount : listings.length}
      section='apps'
      tintStyle={tintStyle(detail.listing.app.tint)}
      hero={
        <AppHero
          listing={detail.listing}
          meta={meta}
          backHref={`/sources/${source.slug}`}
          actions={get.actions}
          note={get.note}
          barAction={get.barAction}
          share={
            <ShareButton
              tone='tint'
              url={siteUrl(href)}
              title={detail.listing.app.name}
              label={t('share')}
              copiedLabel={t('copiedLink')}
            />
          }
        />
      }
    >
      <AppDetailView
        listing={detail.listing}
        description={described === undefined ? undefined : { text: described.text, locale: described.locale }}
        latest={detail.latest}
        screenshots={detail.screenshots}
        entitlements={detail.entitlements}
        privacy={detail.privacy}
        versionsHref={`${href}/versions`}
        moreFrom={{
          title: t('moreFrom', { name: source.name }),
          listings,
          sourceSlug: source.slug,
          hrefFor: (id) => `/sources/${source.slug}/apps/${encodeURIComponent(id)}`
        }}
        reportHref={reportHref(source.slug, source.feedUrl)}
        reportLabel={t('report')}
      />
      <JsonLd
        data={[
          softwareApplication({
            path: href,
            name: detail.listing.app.name,
            description: described?.text ?? detail.listing.app.subtitle,
            iconUrl: detail.listing.app.iconUrl,
            category: detail.listing.app.category,
            developer: detail.listing.app.developer,
            latest: detail.latest,
            labels: detail.listing.app.labels,
            now
          }),
          breadcrumbs(await sourceAppTrail(source, detail.listing.app.name, href))
        ]}
      />
    </StorefrontChrome>
  )
}
