import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { storesFor } from '@altshelf/constants/stores'
import { ShareButton } from '@/components/storefront/share-button'
import { repository } from '@/data/repository'
import { publisherText } from '@/i18n/publisher-text'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { AppDetailView, AppHero } from '@/modules/storefront/app-detail'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { InstallActions } from '@/modules/storefront/install-actions'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

/** The three clients, in the `app` namespace's words. */
const CLIENT_KEYS = { pal: 'clientPal', classic: 'clientClassic', sidestore: 'clientSidestore' } as const

export async function generateMetadata(
  props: PageProps<'/[locale]/sources/[slug]/apps/[bundleId]'>
): Promise<Metadata> {
  const params = await props.params
  const catalog = repository()
  const [source, detail] = await Promise.all([
    catalog.source(params.slug),
    catalog.app(params.slug, idOf(params.bundleId))
  ])
  if (source === null || detail === null) {
    return {}
  }

  return pageMetadata({
    title: detail.listing.app.name,
    description:
      detail.listing.app.subtitle ?? detail.description ?? `${detail.listing.app.name}, from ${source.name}.`,
    canonical: `/sources/${source.slug}/apps/${params.bundleId}`
  })
}

/**
 * One app as one source offers it: the product page (§19.7), with Get installing from this source, the nav bar
 * tinted with the app's colour and leading back to the source's apps, and more from this source's other listings.
 */
export default async function AppPage(props: PageProps<'/[locale]/sources/[slug]/apps/[bundleId]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const catalog = repository()
  const bundleId = idOf(params.bundleId)
  const [source, detail, listings] = await Promise.all([
    catalog.source(params.slug),
    catalog.app(params.slug, bundleId),
    catalog.listings(params.slug)
  ])
  if (source === null || detail === null) {
    notFound()
  }

  const t = await getTranslations('app')
  const words = await getTranslations('source')
  const described = publisherText(detail.description, detail.localized, 'description', params.locale)
  const meta = [t('metaFree'), ...storesFor(detail.listing.kinds).map((store) => t(CLIENT_KEYS[store]))].join(' · ')
  const href = `/sources/${source.slug}/apps/${params.bundleId}`

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='apps'
      navTitle={detail.listing.app.name}
      backHref={`/sources/${source.slug}/apps`}
      tintStyle={tintStyle(detail.listing.app.tint)}
      hero={
        <AppHero
          listing={detail.listing}
          screenshots={detail.screenshots}
          meta={meta}
          actions={
            <>
              <InstallActions
                feedUrl={source.feedUrl}
                label={words('get')}
                title={words('installApp', { name: detail.listing.app.name })}
                tone='tint'
              />
              <ShareButton
                tone='tint'
                url={siteUrl(href)}
                title={detail.listing.app.name}
                label={t('share')}
                copiedLabel={t('copiedLink')}
              />
            </>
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
          hrefFor: (id) => `/sources/${source.slug}/apps/${encodeURIComponent(id)}`
        }}
        reportHref={reportHref(source.slug, source.feedUrl)}
        reportLabel={t('report')}
      />
    </StorefrontChrome>
  )
}
