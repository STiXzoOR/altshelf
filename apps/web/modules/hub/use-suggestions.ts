'use client'

import { useTranslations } from 'next-intl'
import type { Suggestions } from '@/components/storefront/search-suggestions'
import { categoryIcon } from '@/modules/hub/categories'
import { useCategoryGroup } from '@/modules/hub/visible-categories'
import { labelWordsOf } from '@/modules/shell/labels'
import { GAMES_HREF } from '@/modules/shell/tabs'

/** What a search of the whole catalogue suggests with, in the reader's words. Games are a tab, and a category all the same. */
export function useSuggestions(): Suggestions {
  const t = useTranslations('hub')
  const offline = useTranslations('pwa')
  const labels = useTranslations('labels')
  const categories = useCategoryGroup()

  return {
    words: {
      label: t('suggestionsLabel'),
      recent: t('recent'),
      category: t('suggestionsCategory'),
      topHits: t('suggestionsTopHits'),
      sources: t('sources'),
      closest: t('closestMatches'),
      nothing: (query) => t('nothingFor', { query }),
      unreachable: t('searchUnreachable'),
      offline: offline('offlineTitle'),
      retry: t('retry'),
      labels: labelWordsOf(labels),
      count: (count) => t('suggestionsCount', { count })
    },
    categories: [{ href: GAMES_HREF, label: t('games'), icon: categoryIcon('games') }, ...categories.items]
  }
}
