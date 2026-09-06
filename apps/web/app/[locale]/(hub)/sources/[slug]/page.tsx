import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Listing } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ShareButton } from '@/components/storefront/share-button'
import { StoreSwitch } from '@/components/storefront/store-switch'
import { repository } from '@/data/repository'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { InstallActions } from '@/modules/storefront/install-actions'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'
import { SourceDetailView, SourceHero } from '@/modules/storefront/source-detail'

/** How many Today cards a source's Featured shelf holds when the publisher chose none. */
const FEATURED_FALLBACK = 6

/**
 * What the Featured shelf holds: the publisher's `featuredApps` in their order, else the first listings that have
 * artwork to fill a card with. A card with no screenshot is the icon on the tint, which is a fallback rather than
 * a feature, so the fallback shelf takes only apps with screenshots and shows nothing when none has any.
 */
function featuredOf(featuredApps: readonly string[], listings: readonly Listing[]): readonly Listing[] {
  const chosen = featuredApps
    .map((bundleId) => listings.find((listing) => listing.app.bundleId === bundleId))
    .filter((listing) => listing !== undefined)
  if (chosen.length > 0) {
    return chosen
  }

  return listings.filter((listing) => (listing.app.screenshots?.length ?? 0) > 0).slice(0, FEATURED_FALLBACK)
}

/**
 * One source's storefront. ADR 0004: every source page is the storefront.
 *
 * No `generateStaticParams`, per §7.2: the catalogue is a few hundred sources and tens of thousands of app pages,
 * and enumerating them would make every deploy reach the database before anything could serve. The page renders on
 * first request and is cached under `source:<slug>`.
 */
export async function generateMetadata(props: PageProps<'/[locale]/sources/[slug]'>): Promise<Metadata> {
  const params = await props.params
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }
  const t = await getTranslations('source')

  return pageMetadata({
    title: source.name,
    description: source.subtitle ?? source.description ?? t('metaSource', { name: source.name }),
    canonical: `/sources/${source.slug}`
  })
}

/**
 * The source's front as the product page (§20.9): the tinted hero, the store switch on a phone, then the body at
 * the product page's rhythm — the notices, the ribbon, Featured, the description, News, Apps, Information, the
 * report link. A source with nothing in it shows the hero and one empty state.
 */
export default async function SourcePage(props: PageProps<'/[locale]/sources/[slug]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and §7.2's static shell is
  // what makes tens of thousands of catalogue pages affordable. A layout's call does not cover a page: Next
  // renders the two in parallel.
  setRequestLocale(params.locale)
  const catalog = repository()
  const source = await catalog.source(params.slug)
  if (source === null) {
    notFound()
  }

  const [listings, news] = await Promise.all([catalog.listings(source.slug), catalog.news(source.slug)])
  const notices = source.trust === 'unverified' ? ['unverified', ...source.flags] : source.flags
  const t = await getTranslations('source')
  const words = await getTranslations('notices')
  const preferences = await getTranslations('settings')

  /** The flags in the `notices` namespace's words, keyed by the flag `CONTEXT.md` fixes. */
  const flagKeys: Record<string, string> = {
    nsfw: 'flagNsfw',
    tweaked: 'flagTweaked',
    jailbreak: 'flagJailbreak'
  }

  const storeOptions = [
    { value: 'all', label: preferences('storeAll') },
    { value: 'pal', label: preferences('storePal') },
    { value: 'classic', label: preferences('storeClassic') },
    { value: 'sidestore', label: preferences('storeSidestore') }
  ] as const

  const home = `/sources/${source.slug}`
  const hrefFor = (bundleId: string) => `${home}/apps/${encodeURIComponent(bundleId)}`
  const installTitle = t('addToClientTitle', { name: source.name })

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='home'
      tintStyle={tintStyle(source.tint)}
      hero={
        <SourceHero
          source={source}
          listings={listings}
          actions={
            <>
              <InstallActions feedUrl={source.feedUrl} label={t('addToClient')} title={installTitle} tone='tint' />
              <ShareButton
                tone='tint'
                url={siteUrl(home)}
                title={source.name}
                label={t('share')}
                copiedLabel={t('copiedLink')}
              />
            </>
          }
        />
      }
    >
      {/* The store filter lives in the sidebar's lockup from `sm`; a phone has no sidebar, so it sits under the
          hero where the App Store puts its own segmented controls. */}
      <div data-slot='source-store-switch' className='px-4 pt-4 sm:hidden'>
        <StoreSwitch label={preferences('storeLabel')} options={storeOptions} />
      </div>

      <SourceDetailView
        source={source}
        listings={listings}
        featured={featuredOf(source.featuredApps, listings)}
        news={news}
        hrefFor={hrefFor}
        home={home}
        reportHref={reportHref(source.slug, source.feedUrl)}
        notices={
          notices.length === 0 ? undefined : (
            <div className='flex flex-col gap-3'>
              {notices.map((notice) => (
                <NoticeGate key={notice} notice={notice}>
                  <p>
                    {notice === 'unverified'
                      ? words('unverified')
                      : words('flagged', { label: words(flagKeys[notice] ?? notice) })}
                  </p>
                </NoticeGate>
              ))}
            </div>
          )
        }
        empty={
          <EmptyState
            title={t('appsEmptyTitle')}
            body={t('appsEmptyBody')}
            action={<InstallActions feedUrl={source.feedUrl} label={t('addAnyway')} title={installTitle} size='sm' />}
          />
        }
      />
    </StorefrontChrome>
  )
}
