import { getTranslations } from 'next-intl/server'
import type { Listing } from '@altshelf/constants/catalog'
import { LockupList } from '@/components/storefront/lockup-list'
import { Pagination } from '@/components/storefront/pagination'
import { SegmentedLinks } from '@/components/storefront/segmented-links'
import { hub } from '@/data/hub'
import { type AppList, LIST_ORDERS, listHref, type ListPlace } from '@/modules/hub/list-address'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'

/** Sixteen rows of three, or twenty-four of two. */
const PAGE_SIZE = 48

/** One page of a list of apps, and where it is. */
export interface SortedApps {
  listings: readonly Listing[]
  total: number
  pages: number
  place: ListPlace
}

const pagesOf = (total: number): number => Math.max(1, Math.ceil(total / PAGE_SIZE))

async function read(category: string | undefined, store: StoreFilter, place: ListPlace): Promise<SortedApps> {
  const found = await hub().search({
    q: '',
    ...(category === undefined ? {} : { category }),
    ...(store === 'all' ? {} : { store }),
    sort: place.order,
    offset: (place.page - 1) * PAGE_SIZE,
    limit: PAGE_SIZE
  })

  return { listings: found.listings, total: found.total, pages: pagesOf(found.total), place }
}

/**
 * The page of a category's apps an address names, or of the whole catalogue's where it names none; nothing past the end.
 *
 * A reader's store can have fewer pages than the address was made for. The store is no part of the address, so that is not
 * a wrong one (ADR 0043): it shows the last page the store has.
 */
export async function sortedApps(
  category: string | undefined,
  store: StoreFilter,
  place: ListPlace
): Promise<SortedApps | null> {
  const apps = await read(category, store, place)
  if (place.page <= apps.pages) {
    return apps
  }
  if (store === 'all' || place.page > (await read(category, 'all', place)).pages) {
    return null
  }

  return read(category, store, { ...place, page: apps.pages })
}

interface SortedListProps {
  list: AppList
  apps: SortedApps
  /** What the list holds, for a reader choosing between the several a page has. */
  label: string
}

/** Every app of a category, or of the catalogue, in the order its reader asks for, 48 to a page. Each order and each page is a link. */
export async function SortedList(props: SortedListProps) {
  const t = await getTranslations('hub')
  const source = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')
  const words = { sources: t('sortSources'), recent: t('sortRecent'), name: t('sortName') }
  const place = props.apps.place

  return (
    <div data-slot='sorted-list' className='flex flex-col gap-3'>
      <div data-slot='sorted-list-toolbar' className='flex items-center justify-between gap-6'>
        <div className='min-w-0 grow sm:grow-0'>
          <SegmentedLinks
            label={t('sortLabel')}
            value={place.order}
            options={LIST_ORDERS.map((order) => ({
              value: order,
              label: words[order],
              href: listHref(props.list, { order, page: 1 })
            }))}
          />
        </div>
        <p role='status' className='text-callout text-muted-foreground tabular-nums phone:sr-only'>
          {t('resultCount', { count: props.apps.total })}
        </p>
      </div>
      <LockupList
        listings={props.apps.listings}
        label={props.label}
        getLabel={source('get')}
        hrefFor={(bundleId) => `/apps/${encodeURIComponent(bundleId)}`}
        labelWords={labelWordsOf(labels)}
        revealLabel={notices('reveal')}
      />
      <Pagination
        className='pt-3'
        label={t('pages')}
        page={place.page}
        total={props.apps.pages}
        hrefFor={(page) => listHref(props.list, { ...place, page })}
        previousLabel={t('previous')}
        nextLabel={t('next')}
        countLabel={t('pageOf', { page: place.page, total: props.apps.pages })}
      />
    </div>
  )
}
