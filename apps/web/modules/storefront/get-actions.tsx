import type * as React from 'react'
import { getTranslations } from 'next-intl/server'
import type { StoreId } from '@altshelf/constants/catalog'
import { GetButton } from '@/components/storefront/get-flow'
import { NotForYourStore } from '@/components/storefront/not-for-your-store'
import type { StoreFilter } from '@/modules/shell/preferences'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import {
  type GetTarget,
  hasRefusedCopy,
  isForStore,
  recommendedOf,
  type ResolvedTarget,
  storesOf
} from '@/modules/storefront/get-links'

interface GetActionsOptions {
  target: GetTarget
  /** What the page has read of it. */
  resolved: ResolvedTarget
  /** The store the page is rendered for (ADR 0048). */
  store: StoreFilter
  /** The stores that have a use for it, where that is known to be fewer than take its address: a source of other apps. */
  usefulFor?: readonly StoreId[] | undefined
}

interface GetActions {
  /** On the header. */
  actions: React.ReactNode
  /** What Get opens, beside it. */
  note?: string
  /** On a phone's bar, once the header has gone. */
  barAction?: React.ReactNode
}

/** The Get or the Add of a page about one thing, or what says that the reader's store has none (ADR 0043). */
export async function getActions(options: GetActionsOptions): Promise<GetActions> {
  const t = await getTranslations('get')
  const app = await getTranslations('app')
  const source = await getTranslations('source')
  const resolved = options.resolved
  const store = options.store

  const useful = options.usefulFor
  if (!isForStore(resolved, store) || (store !== 'all' && useful?.includes(store) === false)) {
    const stores = useful ?? storesOf(resolved)
    const copy = stores.length === 0 ? recommendedOf(resolved) : null
    const isRefused = hasRefusedCopy(resolved)
    const line =
      store !== 'all' && (stores.length > 0 || isRefused)
        ? app('unavailableOn', { store: app(STORE_NAME_KEYS[store]) })
        : app(isRefused ? 'refused' : 'unavailable')

    return {
      actions: (
        <NotForYourStore
          line={line}
          source={copy === null ? undefined : { href: `/sources/${copy.slug}`, label: app('seeSource') }}
          stores={stores.map((id) => {
            const name = app(STORE_NAME_KEYS[id])
            return { id, name, switchLabel: app('switchTo', { store: name }) }
          })}
        />
      )
    }
  }

  const isApp = options.target.kind === 'app'
  const label = isApp ? source('get') : t('add')
  const [only, ...others] = storesOf(resolved)
  const note =
    isApp && store === 'all' && only !== undefined && others.length === 0
      ? t('needs', { store: app(STORE_NAME_KEYS[only]) })
      : store === 'all'
        ? t(isApp ? 'opensInAny' : 'addsToAny')
        : t(isApp ? 'opensIn' : 'addsTo', { store: app(STORE_NAME_KEYS[store]) })

  return {
    actions: <GetButton target={options.target} resolved={resolved} label={label} tone='header' />,
    note,
    barAction: <GetButton target={options.target} resolved={resolved} label={label} />
  }
}
