'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { inTab } from '@/lib/tab-title'
import { answeredWords } from '@/modules/hub/answered-words'

interface ResultsTitleProps {
  /** The words in the address the server answered, which name the page until the results say otherwise. */
  query: string
}

/**
 * The words of the Apps page's title, and of its tab: "Apps", or "Results for “…”" over a search.
 *
 * A reader who types changes the address and asks the server for nothing, so the title follows the results under it.
 * Where the search was not answered there are results for no words, and it is "Search".
 */
export function ResultsTitle(props: ResultsTitleProps) {
  const t = useTranslations('hub')
  const answered = React.useSyncExternalStore(answeredWords.subscribe, answeredWords.get, () => undefined)
  const words = answered === undefined ? props.query : answered

  const title = words === null ? t('searchTitle') : words === '' ? t('browseTitle') : t('resultsFor', { query: words })

  React.useEffect(() => {
    document.title = inTab(title)
  }, [title])

  return title
}
