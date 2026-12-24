import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { Listing } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { ShareButton } from '@/components/storefront/share-button'
import { repository } from '@/data/repository'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { type GetTarget, isForStore, resolvedSource } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'
import { SourceDetailView, SourceHero } from '@/modules/storefront/source-detail'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The stores by their full names, in the `app` namespace. */
const CLIENT_KEYS = {
  pal: 'clientPal',
  classic: 'clientClassic',
  sidestore: 'clientSidestore',
  feather: 'clientFeather',
  livecontainer: 'clientLivecontainer'
} as const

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
export async function generateMetadata(props: PageProps<'/[locale]/[store]/sources/[slug]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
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
 * The source's front as the product page (§20.9): the tinted hero, then the body at the product page's rhythm — the notices, the ribbon, Featured, the description, News, Apps, Information, the
 * report link. A source with nothing in it shows the hero and one empty state.
 */
export default async function SourcePage(props: PageProps<'/[locale]/[store]/sources/[slug]'>) {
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

  const store = storeOf(params.store)
  const [listings, news, now] = await Promise.all([
    catalog.listings(source.slug, store),
    catalog.news(source.slug),
    catalog.instant()
  ])
  // The feed's count under every store; what the store can install under one (ADR 0043).
  const appCount = store === 'all' ? source.appCount : listings.length
  const notices = source.trust === 'unverified' ? ['unverified', ...source.flags] : source.flags
  const t = await getTranslations('source')
  const words = await getTranslations('notices')
  const format = await getFormatter()

  /** The flags in the `notices` namespace's words, keyed by the flag `CONTEXT.md` fixes. */
  const flagKeys: Record<string, string> = {
    nsfw: 'flagNsfw',
    tweaked: 'flagTweaked',
    jailbreak: 'flagJailbreak'
  }
  // One sentence for everything the ribbon's Trust and Content badges need explaining (§9, 2026-09-07).
  const labels = format.list(source.flags.map((flag) => words(flagKeys[flag] ?? flag)))
  const sentence =
    source.trust === 'unverified' && source.flags.length > 0
      ? words('summaryBoth', { labels })
      : source.trust === 'unverified'
        ? words('summaryUnverified')
        : source.flags.length > 0
          ? words('summaryFlagged', { labels })
          : undefined

  const home = `/sources/${source.slug}`
  const hrefFor = (bundleId: string) => `${home}/apps/${encodeURIComponent(bundleId)}`
  const target: GetTarget = { kind: 'source', slug: source.slug, name: source.name }
  const resolved = resolvedSource(source)
  const get = await getTranslations('get')
  const app = await getTranslations('app')
  const isAddable = isForStore(resolved, store)

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={appCount}
      section='home'
      tintStyle={tintStyle(source.tint)}
      hero={
        <SourceHero
          source={source}
          listings={listings}
          appCount={appCount}
          actions={
            isAddable ? (
              <GetButton target={target} resolved={resolved} label={get('add')} tone='header' />
            ) : store === 'all' ? null : (
              <span data-slot='unavailable' className='text-body'>
                {app('unavailableOn', { store: app(CLIENT_KEYS[store]) })}
              </span>
            )
          }
          note={
            !isAddable
              ? undefined
              : store === 'all'
                ? get('addsToAny')
                : get('addsTo', { store: app(CLIENT_KEYS[store]) })
          }
          barAction={isAddable ? <GetButton target={target} resolved={resolved} label={get('add')} /> : undefined}
          share={
            <ShareButton
              tone='tint'
              url={siteUrl(home)}
              title={source.name}
              label={t('share')}
              copiedLabel={t('copiedLink')}
            />
          }
        />
      }
    >
      <SourceDetailView
        source={source}
        listings={listings}
        appCount={appCount}
        store={store}
        featured={featuredOf(source.featuredApps, listings)}
        news={news}
        now={now}
        hrefFor={hrefFor}
        home={home}
        reportHref={reportHref(source.slug, source.feedUrl)}
        notices={
          sentence === undefined ? undefined : (
            <NoticeGate notices={notices} dismissLabel={words('dismiss')}>
              {sentence}
            </NoticeGate>
          )
        }
        empty={
          <EmptyState
            title={t('appsEmptyTitle')}
            body={t('appsEmptyBody')}
            action={
              isAddable ? (
                <GetButton target={target} resolved={resolved} label={t('addAnyway')} name={t('addAnyway')} />
              ) : undefined
            }
          />
        }
      />
    </StorefrontChrome>
  )
}
