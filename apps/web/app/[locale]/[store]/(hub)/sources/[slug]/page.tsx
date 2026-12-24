import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { Flag, Listing } from '@altshelf/constants/catalog'
import { type Label, labelsOf } from '@altshelf/constants/labels'
import { canAddSource, storesFor } from '@altshelf/constants/stores'
import { CopyLinkButton } from '@/components/storefront/copy-link-button'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { repository } from '@/data/repository'
import type { SourceDetail } from '@/data/types'
import { siteUrl } from '@/lib/site'
import { tintStyle } from '@/lib/tint'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { getActions } from '@/modules/storefront/get-actions'
import { type GetTarget, isForStore, resolvedSource } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'
import { reportHref } from '@/modules/storefront/report'
import { SourceDetailView, SourceHero } from '@/modules/storefront/source-detail'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The label a reviewer's flag is said as. */
const LABEL_OF: Readonly<Record<Flag, Label>> = { nsfw: 'mature', tweaked: 'tweaked', jailbreak: 'jailbreak' }

/**
 * The app on the card across the page: the first the publisher features, else the first with screenshots to fill a card
 * that is not mature. One that nothing here can install leads nowhere, so it is never the one. None is picked for a source
 * that no longer answers, because its pictures have mostly gone with it.
 */
function featuredOf(source: SourceDetail, listings: readonly Listing[]): Listing | undefined {
  const installable = listings.filter((listing) => listing.kinds.length > 0)
  const chosen = source.featuredApps.flatMap(
    (bundleId) => installable.find((listing) => listing.app.bundleId === bundleId) ?? []
  )
  // Without a picture that loads and without a colour of its own a card would be an empty field.
  const isReached = source.health === 'healthy'
  const first = chosen.find(
    (listing) => listing.app.tint !== undefined || (isReached && (listing.app.screenshots?.length ?? 0) > 0)
  )
  if (!isReached) {
    // Pictures that have gone would keep its icon off the card.
    return first === undefined ? undefined : { ...first, app: { ...first.app, screenshots: [] } }
  }
  if (first !== undefined) {
    return first
  }

  return installable.find((listing) => listing.app.sensitive !== true && (listing.app.screenshots?.length ?? 0) > 0)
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

/** The source's front: the header, then the body. A source with nothing in it shows the header and one empty state. */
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
  const panel = await getTranslations('get')
  const format = await getFormatter()

  // What everything in it is labelled, for the badges and for the one sentence that explains them (§9).
  const labels = labelsOf({
    flags: source.flags,
    feedNsfw: source.sensitive,
    beta: false,
    kinds: [],
    patreon: false
  })
  const labelWords = labelWordsOf(await getTranslations('labels'))
  const flagged = format.list(source.flags.map((flag) => labelWords[LABEL_OF[flag]]))
  const sentence =
    source.trust === 'unverified' && source.flags.length > 0
      ? words('summaryBoth', { labels: flagged })
      : source.trust === 'unverified'
        ? words('summaryUnverified')
        : source.flags.length > 0
          ? words('summaryFlagged', { labels: flagged })
          : undefined

  const home = `/sources/${source.slug}`
  const hrefFor = (bundleId: string) => `${home}/apps/${encodeURIComponent(bundleId)}`
  const target: GetTarget = { kind: 'source', slug: source.slug, name: source.name }
  const resolved = resolvedSource(source)
  // Everything in it may be for other stores than the reader's, which is another thing than having nothing in it.
  const isElsewhere = store !== 'all' && listings.length === 0 && source.appCount > 0
  const others = isElsewhere ? await catalog.listings(source.slug, 'all') : []
  const usefulFor = storesFor([...new Set(others.flatMap((listing) => listing.kinds))]).filter((id) =>
    canAddSource(id, source)
  )
  const add = await getActions({ target, resolved, store, ...(usefulFor.length === 0 ? {} : { usefulFor }) })
  const isAddable = usefulFor.length === 0 && isForStore(resolved, store)
  const storeName = store === 'all' ? '' : (await getTranslations('app'))(STORE_NAME_KEYS[store])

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
          actions={add.actions}
          note={add.note}
          barAction={add.barAction}
          share={<CopyLinkButton url={siteUrl(home)} label={panel('copyLink')} copiedLabel={panel('copied')} />}
        />
      }
    >
      <SourceDetailView
        source={source}
        listings={listings}
        appCount={appCount}
        store={store}
        labels={labels}
        featured={featuredOf(source, listings)}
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
            title={isElsewhere ? t('appsElsewhereTitle', { store: storeName }) : t('appsEmptyTitle')}
            body={
              isElsewhere ? t('appsElsewhereBody', { count: source.appCount, store: storeName }) : t('appsEmptyBody')
            }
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
