'use client'

import { useLocale, useTranslations } from 'next-intl'
import { SearchField } from '@/components/storefront/search-field'
import { localePath } from '@/i18n/paths'
import { useSuggestions } from '@/modules/hub/use-suggestions'

interface HubSearchFieldProps {
  /** What was searched, over the results. */
  query?: string | undefined
}

/** The search on a page, for a phone and an iPad. A desktop has it in the sidebar. */
export function HubSearchField(props: HubSearchFieldProps) {
  const t = useTranslations('hub')
  const suggestions = useSuggestions()

  return (
    <SearchField
      // A new search is a new page, and its field opens with its own words.
      key={props.query}
      label={t('searchFieldLabel')}
      placeholder={t('searchFieldPlaceholder')}
      action={localePath(useLocale(), '/apps')}
      surface='glass'
      defaultValue={props.query}
      remembers
      suggestions={suggestions}
      className='-mt-1 pb-2.75 desktop:hidden'
    />
  )
}
