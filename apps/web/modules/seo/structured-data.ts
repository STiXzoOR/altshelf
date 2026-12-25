/**
 * What a page is about, in schema.org's words, for a search engine.
 *
 * Only what the page says and the feed gave. There is no rating and no review, because AltShelf has none; Google shows an
 * app's own kind of result only with one, and goes without here.
 */
import type { Label } from '@altshelf/constants/labels'
import type { Category } from '@altshelf/core/categories'
import { addressIn } from '@/i18n/offered'
import { siteUrl } from '@/lib/site'
import { descriptionText, titleText } from '@/modules/seo/text'
import { REPOSITORY } from '@/modules/storefront/report'

const SITE_NAME = 'AltShelf'

/** The most items a list names. It is one page of the longest list, and the sitemap has the rest. */
const ITEMS = 48

/** Google's names for the kinds of app it knows. */
const APPLICATION_CATEGORIES: Readonly<Record<Exclude<Category, 'other'>, string>> = {
  developer: 'DeveloperApplication',
  entertainment: 'EntertainmentApplication',
  games: 'GameApplication',
  lifestyle: 'LifestyleApplication',
  'photo-video': 'MultimediaApplication',
  social: 'SocialNetworkingApplication',
  utilities: 'UtilitiesApplication'
}

const hasOwnName = (category: string): category is keyof typeof APPLICATION_CATEGORIES =>
  category in APPLICATION_CATEGORIES

/** A page a list or a trail leads to. */
export interface PageLink {
  name: string
  /** Its path, without a language. */
  path: string
}

export interface AppSubject extends PageLink {
  description?: string | undefined
  iconUrl?: string | undefined
  category?: string | undefined
  developer?: string | undefined
  latest?: { version: string; date?: string | undefined; minOs?: string | undefined } | undefined
  labels: readonly Label[]
  /** When the catalogue was last indexed. A version dated after it is a mistake in the feed. */
  now?: Date | null | undefined
}

/** The search is one Google no longer draws a field for (2024-11-21) and other readers of the vocabulary still use. */
export function webSite() {
  return {
    '@type': 'WebSite',
    name: SITE_NAME,
    url: siteUrl('/'),
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: siteUrl('/apps?q={search_term_string}') },
      'query-input': 'required name=search_term_string'
    }
  }
}

export function organization() {
  return {
    '@type': 'Organization',
    name: SITE_NAME,
    url: siteUrl('/'),
    logo: siteUrl('/icons/icon-512.png'),
    sameAs: [REPOSITORY]
  }
}

function pictureOf(app: AppSubject) {
  const isShown = !app.labels.includes('mature') && app.iconUrl?.startsWith('https://') === true

  return isShown ? { image: app.iconUrl } : {}
}

/** The newest version's date is when the app last changed. When it first came out, no feed says. */
function versionOf(app: AppSubject) {
  const latest = app.latest
  if (latest === undefined) {
    return {}
  }
  const isDated = latest.date !== undefined && (app.now == null || new Date(latest.date) <= app.now)

  return { softwareVersion: latest.version, ...(isDated ? { dateModified: latest.date?.slice(0, 10) } : {}) }
}

/** The system in the form Google's own example has it, "Android 1.6". */
function systemOf(app: AppSubject): string {
  const minOs = app.latest?.minOs ?? ''

  return /^\d+(?:\.\d+)*$/.test(minOs) ? `iOS ${minOs}` : 'iOS'
}

export function softwareApplication(app: AppSubject) {
  return {
    '@type': 'SoftwareApplication',
    name: titleText(app.name),
    url: siteUrl(app.path),
    ...(app.description === undefined ? {} : { description: descriptionText(app.description) }),
    ...pictureOf(app),
    operatingSystem: systemOf(app),
    ...(app.category !== undefined && hasOwnName(app.category)
      ? { applicationCategory: APPLICATION_CATEGORIES[app.category] }
      : {}),
    ...versionOf(app),
    // A feed has one line for whoever made the app, and does not say whether that is a person.
    ...(app.developer === undefined ? {} : { author: { '@type': 'Organization', name: titleText(app.developer) } }),
    // Nothing in a feed costs money but a pledge, and what one costs is Patreon's to say.
    ...(app.labels.includes('patreon') ? {} : { offers: { '@type': 'Offer', price: 0 } })
  }
}

interface ListSubject extends PageLink {
  description: string
  /** In the page's order. One that is there twice is named once. */
  items: readonly PageLink[]
}

/** A page's address as its own metadata gives it: in the reader's language where the words are ours. */
const urlOf = (locale: string, path: string): string => siteUrl(addressIn(locale, path))

export function collection(locale: string, list: ListSubject) {
  const items = [...new Map(list.items.map((item) => [item.path, item])).values()].slice(0, ITEMS)

  return {
    '@type': 'CollectionPage',
    name: titleText(list.name),
    url: urlOf(locale, list.path),
    description: descriptionText(list.description),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: titleText(item.name),
        url: urlOf(locale, item.path)
      }))
    }
  }
}

/** The way to a page from the front, which is always the first step and is not named by the caller. */
export function breadcrumbs(locale: string, trail: readonly PageLink[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: SITE_NAME, path: '/' }, ...trail].map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: titleText(step.name),
      item: urlOf(locale, step.path)
    }))
  }
}
