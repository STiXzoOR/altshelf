/**
 * What each page's share card is about: the catalogue's rows as the shapes `og-card.ts` draws.
 *
 * Each is handed the language of the address it was asked for at. An image is a route handler and not a page, so
 * `setRequestLocale` would be forgotten there and next-intl would look for a header.
 *
 * One function for each kind of page, `null` where the page itself answers 404. Every card is the same whatever store a
 * reader chose: whoever receives a link has not chosen one yet.
 *
 * Artwork that is mature, or may be, never reaches a card (`data/share.ts`): the app or the source is then a title and a
 * line, which is what its page says before anybody lifts the blur.
 */
import { getTranslations } from 'next-intl/server'
import type { AppView, Listing, SourceView, Trust } from '@altshelf/constants/catalog'
import { CATEGORIES } from '@altshelf/core/categories'
import { hub } from '@/data/hub'
import { type CategoryScope, EMULATORS_LIMIT } from '@/data/hub-types'
import { repository } from '@/data/repository'
import { share } from '@/data/share'
import type { SourceDetail } from '@/data/types'
import { categoryKey } from '@/modules/hub/categories'
import type { OgCard, OgIcon } from '@/modules/hub/og-card'
import { isAskable } from '@/modules/hub/og-icons'

/** A card for one page of an app: the app itself, or its version history. */
type AppPart = 'versions'

/** The `source` namespace's words for a trust level. */
const TRUST_KEYS: Readonly<Record<Trust, string>> = {
  official: 'trustOfficial',
  developer: 'trustDeveloper',
  community: 'trustCommunity',
  unverified: 'trustUnverified'
}

const tinted = (tint: string | undefined) => (tint === undefined ? {} : { tint })

const iconOf = (view: Pick<AppView, 'iconHealthy' | 'iconUrl' | 'name'>): OgIcon => ({
  name: view.name,
  ...(view.iconUrl === undefined || view.iconUrl === '' || view.iconHealthy === false ? {} : { url: view.iconUrl })
})

/** The icons that can be fetched, each picture once: several sources often share one, and a row of letters says nothing. */
function shelfOf(views: readonly Pick<AppView, 'iconHealthy' | 'iconUrl' | 'name'>[]): OgIcon[] {
  const icons = views.map((view) => iconOf(view)).filter((icon) => isAskable(icon.url))

  return icons.filter((icon, index) => icons.findIndex((other) => other.url === icon.url) === index)
}

/** How many apps or sources are looked at for a shelf: some share a picture, and some may not be shown. */
const CANDIDATES = 48

/** What a shelf goes on with where too few of the apps every page leads with have an icon that can be fetched. */
const newest = async (category?: string): Promise<readonly Listing[]> => {
  const found = await hub().search({
    q: '',
    sort: 'recent',
    limit: 2 * CANDIDATES,
    ...(category === undefined ? {} : { category })
  })

  return found.listings
}

const mostCarried = async (scope: CategoryScope): Promise<readonly Listing[]> =>
  (await hub().shelves('all', scope)).find((shelf) => shelf.kind === 'popular')?.listings ?? []

async function appIcons(listings: readonly Listing[]): Promise<OgIcon[]> {
  const calm = listings
    .map((listing) => listing.app)
    .filter((app) => app.sensitive !== true && isAskable(iconOf(app).url))
    // A source can list more than a thousand.
    .slice(0, CANDIDATES)
  const shown = await share().shownApps(calm.map((app) => app.bundleId))

  return shelfOf(calm.filter((app) => shown.has(app.bundleId)))
}

async function sourceIcons(sources: readonly SourceView[]): Promise<OgIcon[]> {
  const shown = await share().shownSources(sources.map((source) => source.slug))

  return shelfOf(sources.filter((source) => shown.has(source.slug)))
}

export async function homeCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })
  const stats = await hub().stats()

  return {
    shape: 'page',
    title: t('ogSubtitle'),
    line: stats.apps === 0 ? t('browseLede') : t('ogCount', { apps: stats.apps, sources: stats.sources })
  }
}

export async function newsCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })

  return { shape: 'page', title: t('newsTitle'), line: t('newsLede') }
}

/** One item of the news, in words alone: its picture is one nobody has checked. */
export async function storyCard(locale: string, slug: string, id: string): Promise<OgCard | null> {
  const item = await hub().story(slug, id, 'all')
  if (item === null) {
    return null
  }
  const t = await getTranslations({ locale, namespace: 'hub' })

  return {
    shape: 'page',
    title: item.title,
    nameless: t('newsTitle'),
    line: {
      name: item.sourceName,
      words: t('featureEyebrow', { source: item.sourceName }),
      nameless: t('featureEyebrow', { source: t('ogThisSource') })
    }
  }
}

export async function aboutCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'about' })

  return { shape: 'page', title: t('title'), line: t('lede') }
}

export async function guideCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'guide' })

  return { shape: 'page', title: t('title'), line: t('lede') }
}

export async function statusCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'status' })

  return { shape: 'page', title: t('title'), line: t('lede') }
}

export async function searchCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })

  return { shape: 'page', title: t('searchTitle'), line: t('searchLede') }
}

export async function appsCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })
  const [popular, others, stats] = await Promise.all([mostCarried({ except: 'games' }), newest(), hub().stats()])

  return {
    shape: 'list',
    title: t('browseTitle'),
    count: t('resultCount', { count: stats.apps }),
    icons: await appIcons([...popular, ...others.filter((listing) => listing.app.category !== 'games')])
  }
}

export async function catalogueCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })
  const [front, others, stats] = await Promise.all([hub().shelves('all'), newest(), hub().stats()])
  const popular = front.find((shelf) => shelf.kind === 'popular')?.listings ?? []

  return {
    shape: 'list',
    title: t('catalogueTitle'),
    count: t('resultCount', { count: stats.apps }),
    icons: await appIcons([...popular, ...others])
  }
}

/** Never `null`, unlike a category's: the page is there before the first game is. */
export async function gamesCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })
  const [popular, others, categories] = await Promise.all([
    mostCarried({ only: 'games' }),
    newest('games'),
    hub().categories('all')
  ])

  return {
    shape: 'list',
    title: t('games'),
    count: t('resultCount', { count: categories.find((entry) => entry.id === 'games')?.count ?? 0 }),
    icons: await appIcons([...popular, ...others])
  }
}

export async function emulatorsCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })
  const emulators = await hub().emulators('all', EMULATORS_LIMIT)

  return {
    shape: 'list',
    title: t('emulators'),
    count: t('resultCount', { count: emulators.length }),
    icons: await appIcons(emulators)
  }
}

export async function sourcesCard(locale: string): Promise<OgCard> {
  const t = await getTranslations({ locale, namespace: 'hub' })
  const [sources, stats] = await Promise.all([hub().topSources(CANDIDATES, 'all'), hub().stats()])

  return {
    shape: 'list',
    title: t('sourcesTitle'),
    count: t('sourcesCount', { count: stats.sources }),
    icons: await sourceIcons(sources)
  }
}

export async function categoryCard(locale: string, category: string): Promise<OgCard | null> {
  if (!CATEGORIES.some((known) => known === category)) {
    return null
  }
  const [front, categories] = await Promise.all([hub().categoryFront(category, 'all'), hub().categories('all')])
  if (front === null) {
    return null
  }
  const t = await getTranslations({ locale, namespace: 'hub' })
  const words = await getTranslations({ locale, namespace: 'app' })
  const count = categories.find((entry) => entry.id === category)?.count ?? front.total

  return {
    shape: 'list',
    title: words(categoryKey(category)),
    count: t('resultCount', { count }),
    icons: await appIcons([...front.popular, ...(await newest(category))])
  }
}

interface AppSubject {
  app: AppView
  tint: string | undefined
  source: string | undefined
  part: AppPart | undefined
  /** Whether its artwork may leave the site. */
  isShown: boolean
  /** What stands under the name when it may not. */
  line: string
}

async function cardOf(locale: string, subject: AppSubject): Promise<OgCard> {
  const app = subject.app
  const t = await getTranslations({ locale, namespace: 'hub' })
  const nameless = t('ogNamelessApp')
  if (!subject.isShown || app.sensitive === true) {
    return { shape: 'page', title: app.name, nameless, line: subject.line }
  }
  const words = await getTranslations({ locale, namespace: 'app' })
  const source = await getTranslations({ locale, namespace: 'source' })
  const subtitle = subject.part === 'versions' ? source('versionHistory') : app.subtitle

  return {
    shape: 'app',
    icon: iconOf(app),
    name: app.name,
    nameless,
    ...(subtitle === undefined ? {} : { subtitle }),
    ...(subject.source === undefined ? {} : { source: subject.source }),
    // Other is where an app goes when nobody said, so it is not a thing to say.
    ...(app.category === undefined || app.category === 'other' ? {} : { category: words(categoryKey(app.category)) }),
    ...tinted(subject.tint)
  }
}

export async function appCard(locale: string, bundleId: string, part?: AppPart): Promise<OgCard | null> {
  const app = await hub().canonicalApp(bundleId)
  if (app === null) {
    return null
  }
  const t = await getTranslations({ locale, namespace: 'app' })
  const recommended = app.carriers.find((carrier) => carrier.canonical) ?? app.carriers[0]

  return cardOf(locale, {
    app: app.listing.app,
    tint: app.tint,
    source: recommended?.source.name,
    part,
    isShown: (await share().shownApps([bundleId])).has(bundleId),
    line: t('ogCarriers', { count: app.carriers.length })
  })
}

export async function sourceAppCard(
  locale: string,
  slug: string,
  bundleId: string,
  part?: AppPart
): Promise<OgCard | null> {
  const [source, detail] = await Promise.all([repository().source(slug), repository().app(slug, bundleId)])
  if (source === null || detail === null) {
    return null
  }
  const [sources, apps] = await Promise.all([share().shownSources([slug]), share().shownApps([bundleId])])

  return cardOf(locale, {
    app: detail.listing.app,
    tint: detail.tint,
    source: source.name,
    part,
    isShown: sources.has(slug) && apps.has(bundleId),
    line: source.name
  })
}

async function trustOf(locale: string, source: SourceDetail): Promise<string> {
  const t = await getTranslations({ locale, namespace: 'source' })

  return [t(TRUST_KEYS[source.trust]), t('appCount', { count: source.appCount })].join(' · ')
}

const namelessSource = async (locale: string): Promise<string> => {
  const t = await getTranslations({ locale, namespace: 'hub' })

  return t('ogNamelessSource')
}

const mayShow = async (source: SourceDetail): Promise<boolean> =>
  !source.sensitive && (await share().shownSources([source.slug])).has(source.slug)

export async function sourceCard(locale: string, slug: string): Promise<OgCard | null> {
  const source = await repository().source(slug)
  if (source === null) {
    return null
  }
  const trust = await trustOf(locale, source)
  const nameless = await namelessSource(locale)
  if (!(await mayShow(source))) {
    return { shape: 'page', title: source.name, nameless, line: trust }
  }
  const listings = await repository().listings(slug, 'all')
  const featured = source.featuredApps.flatMap(
    (bundleId) => listings.find((listing) => listing.app.bundleId === bundleId) ?? []
  )

  return {
    shape: 'source',
    icon: iconOf(source),
    name: source.name,
    nameless,
    trust,
    icons: await appIcons([...new Set([...featured, ...listings])]),
    ...tinted(source.tint)
  }
}

export async function sourceAppsCard(locale: string, slug: string): Promise<OgCard | null> {
  const source = await repository().source(slug)
  if (source === null) {
    return null
  }
  const t = await getTranslations({ locale, namespace: 'source' })
  const count = t('appCount', { count: source.appCount })
  const nameless = await namelessSource(locale)

  return (await mayShow(source))
    ? {
        shape: 'list',
        title: source.name,
        nameless,
        count,
        icons: await appIcons(await repository().listings(slug, 'all')),
        ...tinted(source.tint)
      }
    : { shape: 'page', title: source.name, nameless, line: count }
}

export async function sourceNewsCard(locale: string, slug: string): Promise<OgCard | null> {
  const source = await repository().source(slug)
  if (source === null) {
    return null
  }
  const nav = await getTranslations({ locale, namespace: 'hub' })
  const t = await getTranslations({ locale, namespace: 'source' })

  return {
    shape: 'page',
    title: nav('news'),
    line: {
      name: source.name,
      words: t('newsLede', { name: source.name }),
      nameless: t('newsLede', { name: nav('ogThisSource') })
    },
    ...tinted(source.tint)
  }
}
