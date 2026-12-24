'use client'

import { useTranslations } from 'next-intl'
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs'
import type { Listing } from '@altshelf/constants/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { Pagination } from '@/components/storefront/pagination'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * How many rows one page of a source's apps holds.
 *
 * A source can carry over a thousand apps, and a page that rendered every one ran to 135,000 pixels on a phone.
 * The App Store never lists more than a screen or two without paging; sixty is twenty rows of three on a desktop
 * and a long but finite scroll on a phone. The search still reads every row, because the rows are all here.
 */
const PAGE_SIZE = 60

/**
 * Every app a source carries, as lockups in a grid, narrowed by the query in the address (§19.7).
 *
 * The filter is the same `data-name` a row already carries — the name, the subtitle and the developer, lowercased
 * — matched in the browser over rows the server rendered: with an empty query every row is in the HTML, and with
 * `?q=` the server renders the narrowed list too, so the page works without JavaScript and a copied link filters
 * the same way. The store switch hides rows in CSS as it always has; this never touches it.
 *
 * The list semantics go on a wrapper rather than on the row: `ItemGroup` is `role="list"`, the row *is* the link,
 * and putting `role="listitem"` on it would destroy the link role. The story gate caught that once already.
 */
interface AppListProps {
  listings: readonly Listing[]
  /** What the list contains, for a reader choosing between the several a page has. */
  label: string
  /** Where a row goes: the bundle id is encoded and appended, because feeds publish ids a path must escape. */
  hrefBase: string
  /** The source whose copies these are. */
  sourceSlug: string
}

/** What a row is searched by. Mirrors the `data-name` in `lockup.tsx`, so what the filter reads is what is shown. */
const nameOf = (listing: Listing): string =>
  [listing.app.name, listing.app.subtitle, listing.app.developer].filter(Boolean).join(' ').toLowerCase()

export function AppList(props: AppListProps) {
  const [query] = useQueryState('q', parseAsString.withDefault(''))
  const [page] = useQueryState('page', parseAsInteger.withDefault(1))
  const t = useTranslations('source')
  const hub = useTranslations('hub')
  const labels = useTranslations('labels')
  const notices = useTranslations('notices')

  if (props.listings.length === 0) {
    return <EmptyState title={t('appsEmptyTitle')} body={t('appsEmptyBody')} />
  }

  const labelWords = labelWordsOf(labels)
  const needle = query.trim().toLowerCase()
  const matched = needle === '' ? props.listings : props.listings.filter((listing) => nameOf(listing).includes(needle))

  // Clamped rather than trusted: a page past the last, from an old link or a narrower search, shows the last.
  const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE))
  const current = Math.min(Math.max(1, page), pages)
  const shown = matched.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  /** The address of one page, carrying the query and nothing at its default. */
  const hrefFor = (target: number): string => {
    const search = new URLSearchParams()
    if (query !== '') {
      search.set('q', query)
    }
    if (target > 1) {
      search.set('page', String(target))
    }
    const encoded = search.toString()

    return encoded === '' ? props.hrefBase : `${props.hrefBase}?${encoded}`
  }

  return (
    <div data-slot='app-list-search' data-query={needle} className='flex flex-col gap-4'>
      {/* Announced rather than shown loudly: a reader who cannot see the rows change hears the count. */}
      <output className='text-sm text-muted-foreground tabular-nums'>
        {hub('resultCount', { count: matched.length })}
      </output>

      {matched.length === 0 ? (
        <EmptyState title={hub('searchEmptyTitle')} body={hub('searchEmptyBody')} />
      ) : (
        <ItemGroup
          data-slot='app-list'
          aria-label={props.label}
          className='grid sm:grid-cols-2 sm:gap-x-7 lg:grid-cols-3'
        >
          {shown.map((listing) => (
            <div key={listing.app.bundleId} role='listitem'>
              <Lockup
                listing={listing}
                size={56}
                rule
                action={<GetButton target={appTarget(listing, props.sourceSlug)} label={t('get')} />}
                labelWords={labelWords}
                href={`${props.hrefBase}/${encodeURIComponent(listing.app.bundleId)}`}
                revealLabel={notices('reveal')}
              />
            </div>
          ))}
        </ItemGroup>
      )}

      <Pagination
        label={hub('pages')}
        page={current}
        total={pages}
        hrefFor={hrefFor}
        previousLabel={hub('previous')}
        nextLabel={hub('next')}
        countLabel={hub('pageOf', { page: current, total: pages })}
      />
    </div>
  )
}
