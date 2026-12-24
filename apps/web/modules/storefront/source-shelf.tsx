import type * as React from 'react'
import { getTranslations } from 'next-intl/server'
import { HelpCircleIcon } from '@hugeicons/core-free-icons'
import type { Listing, StoreId } from '@altshelf/constants/catalog'
import { canAddSource, storesFor } from '@altshelf/constants/stores'
import { Icon } from '@altshelf/ui/components/icon'
import { LeftOutLine, type LeftOutSwitch } from '@/components/storefront/left-out-line'
import { repository } from '@/data/repository'
import type { SourceDetail } from '@/data/types'
import type { StoreFilter } from '@/modules/shell/preferences'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'

/** What a source has to show a reader, for their store. */
interface SourceShelf {
  listings: readonly Listing[]
  /** How many there are: the feed's own count under every store, what is shown under one (ADR 0043). */
  count: number
  /** Whether nobody knows which store installs any of them. */
  isUnknown: boolean
  /** The stores that can use what is in it, when the reader's finds nothing in it. */
  usefulFor: readonly StoreId[]
}

const isOfNoKind = (listing: Listing): boolean => listing.kinds.length === 0

/** The stores that install any of these and take the source they are in. */
const usefulFor = (listings: readonly Listing[], source: SourceDetail): readonly StoreId[] =>
  storesFor([...new Set(listings.flatMap((listing) => listing.kinds))]).filter((id) => canAddSource(id, source))

/** Whether there is nothing to show because all of it is for other stores. */
export const isForOthers = (shelf: SourceShelf): boolean => shelf.listings.length === 0 && shelf.usefulFor.length > 0

/**
 * A source's listings for the reader's store.
 *
 * A store that finds nothing in a source is told apart from a source with nothing in it. Apps of no known kind are shown
 * under every store, because nobody can say that a store does not install them.
 */
export async function shelfOf(source: SourceDetail, store: StoreFilter): Promise<SourceShelf> {
  const listings = await repository().listings(source.slug, store)
  if (listings.length > 0 || store === 'all' || source.appCount === 0) {
    return {
      listings,
      count: store === 'all' ? source.appCount : listings.length,
      isUnknown: listings.length > 0 && listings.every(isOfNoKind),
      usefulFor: []
    }
  }

  const all = await repository().listings(source.slug, 'all')
  const unknown = all.filter(isOfNoKind)

  return {
    listings: unknown,
    count: unknown.length,
    isUnknown: unknown.length > 0,
    usefulFor: usefulFor(all, source)
  }
}

/** What stands under a list that is not all the source has: how much is for other stores, and how much nobody can tell. */
export async function leftOutLine(
  source: SourceDetail,
  shelf: SourceShelf,
  store: StoreFilter
): Promise<React.ReactNode> {
  if (store === 'all' || shelf.count === 0 || shelf.count >= source.appCount) {
    return undefined
  }
  const shown = new Set(shelf.listings.map((listing) => listing.app.bundleId))
  const all = await repository().listings(source.slug, 'all')
  const left = all.filter((listing) => !shown.has(listing.app.bundleId))
  const unknown = left.filter(isOfNoKind).length
  const others = left.length - unknown
  if (left.length === 0) {
    return undefined
  }

  const t = await getTranslations('source')
  const app = await getTranslations('app')
  const panel = await getTranslations('hub')
  const line =
    others > 0 && unknown > 0
      ? t('appsLeftBoth', { others, unknown })
      : others > 0
        ? t('appsLeftOthers', { count: others })
        : t('appsLeftUnknown', { count: unknown })
  const stores: LeftOutSwitch[] = usefulFor(left, source)
    .filter((id) => id !== store)
    .map((id) => {
      const name = app(STORE_NAME_KEYS[id])
      return { id, name, switchLabel: app('switchTo', { store: name }) }
    })

  return (
    <LeftOutLine
      line={line}
      stores={
        unknown > 0 ? [...stores, { id: 'all', name: panel('storeAll'), switchLabel: t('showEveryStore') }] : stores
      }
    />
  )
}

export interface EmptyWords {
  title: string
  body: string
}

/** What a source with nothing to show says: that it is for other stores, or that it has nothing. */
export async function emptyWords(source: SourceDetail, shelf: SourceShelf, store: StoreFilter): Promise<EmptyWords> {
  const t = await getTranslations('source')
  if (store === 'all' || !isForOthers(shelf)) {
    return { title: t('appsEmptyTitle'), body: t('appsEmptyBody') }
  }
  const name = (await getTranslations('app'))(STORE_NAME_KEYS[store])

  return {
    title: t('appsElsewhereTitle', { store: name }),
    body: t('appsElsewhereBody', { count: source.appCount, store: name })
  }
}

interface UnknownKindLineProps {
  line: string
}

/** Why none of the apps under it has a Get. */
export function UnknownKindLine(props: UnknownKindLineProps) {
  return (
    <p data-slot='unknown-kind-line' className='flex items-start gap-2 text-callout text-muted-foreground'>
      <Icon icon={HelpCircleIcon} size={16} strokeWidth={2} className='mt-px shrink-0' />
      <span className='min-w-0'>{props.line}</span>
    </p>
  )
}
