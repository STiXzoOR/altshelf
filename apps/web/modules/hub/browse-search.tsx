'use client'

import { useTranslations } from 'next-intl'
import { useQueryStates } from 'nuqs'
import { SearchField } from '@/components/storefront/search-field'
import { searchParsers } from '@/modules/hub/search-params'

/**
 * The browse page's search field, in the page title (§19.7) — on a phone. From `sm` the sidebar carries the App
 * Store's search field, and the same control twice on one screen is a second thing to explain.
 *
 * It sits in the static shell rather than in the results island, so the shell carries it before the catalogue
 * arrives — and the URL is the state (§7.4), so the island and the field agree without sharing anything but the
 * address. `push` rather than nuqs's default `replace`: the back button restores the previous query.
 */
const DEBOUNCE_MS = 150

export function BrowseSearch() {
  const [, setState] = useQueryStates(searchParsers, { history: 'push' })
  const t = useTranslations('hub')

  return (
    <SearchField
      label={t('searchLabel')}
      placeholder={t('searchPlaceholder')}
      delayMs={DEBOUNCE_MS}
      className='sm:hidden'
      onSearch={(value) => void setState({ q: value })}
    />
  )
}
