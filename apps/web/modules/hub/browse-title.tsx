import { getTranslations } from 'next-intl/server'
import { PageTitle } from '@/components/storefront/page-title'
import { HubSearchField } from '@/modules/hub/hub-search-field'
import type { StoreFilter } from '@/modules/shell/preferences'
import { StorePill } from '@/modules/shell/store-pill'

interface BrowseTitleProps {
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * The Apps page's title: "Apps" with nothing asked for, and "Results for “…”" over a search, as `apps.apple.com`
 * names its search page (spec §20.8). Over a search a phone and an iPad have the field as well, with the words in it.
 *
 * Its own component, awaited by the page, so the title and the results read the address once each (ADR 0044) and
 * the word arrives with the results. It reads the address itself rather than through the island's parsers: one
 * key, and a cache that would be filled twice in the same request otherwise.
 */
export async function BrowseTitle(props: BrowseTitleProps) {
  const t = await getTranslations('hub')
  const raw = (await props.searchParams).q
  const query = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? ''

  return (
    <>
      <PageTitle
        title={query === '' ? t('browseTitle') : t('resultsFor', { query })}
        accessory={<StorePill known={props.store} />}
      />
      {query === '' ? null : <HubSearchField query={query} />}
    </>
  )
}
