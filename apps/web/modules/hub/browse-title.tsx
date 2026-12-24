import { PageTitle } from '@/components/storefront/page-title'
import { HubSearchField } from '@/modules/hub/hub-search-field'
import { ResultsTitle } from '@/modules/hub/results-title'
import type { StoreFilter } from '@/modules/shell/preferences'
import { StorePill } from '@/modules/shell/store-pill'

type Query = Record<string, string | string[] | undefined>

interface BrowseTitleProps {
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
  searchParams: Promise<Query>
}

/** The words an address searches for, or an empty string for one that searches for nothing. */
export const queryIn = (searchParams: Query): string =>
  (Array.isArray(searchParams['q']) ? searchParams['q'][0] : searchParams['q'])?.trim() ?? ''

/**
 * The Apps page's title: "Apps" with nothing asked for, and "Results for “…”" over a search, as `apps.apple.com`
 * names its search page (spec §20.8). Over a search a phone and an iPad have the field as well, with the words in it.
 *
 * Its own component, awaited by the page, so the title and the results read the address once each (ADR 0044) and
 * the word arrives with the results. While the reader types the words follow the results (`results-title.tsx`). It reads the address itself rather than through the island's parsers: one
 * key, and a cache that would be filled twice in the same request otherwise.
 */
export async function BrowseTitle(props: BrowseTitleProps) {
  const query = queryIn(await props.searchParams)

  return (
    <>
      <PageTitle title={<ResultsTitle query={query} />} accessory={<StorePill known={props.store} />} />
      {query === '' ? null : <HubSearchField query={query} />}
    </>
  )
}
