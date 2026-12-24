import { getLocale, getTranslations } from 'next-intl/server'
import { SearchField } from '@/components/storefront/search-field'
import { localePath } from '@/i18n/paths'

interface HubSearchFieldProps {
  /** What was searched, over the results. */
  query?: string | undefined
}

/** The search on a page, for a phone and an iPad. A desktop has it in the sidebar. */
export async function HubSearchField(props: HubSearchFieldProps) {
  const t = await getTranslations('hub')

  return (
    <SearchField
      // A new search is a new page, and its field opens with its own words.
      key={props.query}
      label={t('searchFieldLabel')}
      placeholder={t('searchFieldPlaceholder')}
      action={localePath(await getLocale(), '/apps')}
      surface='glass'
      defaultValue={props.query}
      remembers
      className='-mt-1 pb-2.75 desktop:hidden'
    />
  )
}
