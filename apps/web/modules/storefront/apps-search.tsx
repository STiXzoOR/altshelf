'use client'

import { useTranslations } from 'next-intl'
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs'
import { SearchField } from '@/components/storefront/search-field'

/**
 * The search field in the title of a source's apps page (§19.7), bound to `?q=`.
 *
 * The URL is the state (§7.4) and nothing else is: the list below reads the same key and filters what the server
 * already rendered, so typing costs no request. `replace` rather than `push`, because every keystroke is a
 * refinement of one search rather than a place the back button should return to.
 */
const DEBOUNCE_MS = 150

export function AppsSearch() {
  const [query, setQuery] = useQueryState('q', parseAsString.withDefault(''))
  // A new query starts from its first page: page three of the old search is nowhere in the new one.
  const [, setPage] = useQueryState('page', parseAsInteger)
  const t = useTranslations('hub')

  return (
    <SearchField
      label={t('searchLabel')}
      placeholder={t('searchPlaceholder')}
      delayMs={DEBOUNCE_MS}
      defaultValue={query}
      onSearch={(value) => {
        void setQuery(value === '' ? null : value)
        void setPage(null)
      }}
    />
  )
}
