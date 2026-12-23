'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { CATEGORIES, type Category } from '@altshelf/core/categories'
import type { SidebarGroupItems } from '@/components/storefront/sidebar'
import type { CategoryCount } from '@/data/hub-types'
import { CATEGORY_MINIMUM_APPS, categoryIcon, categoryKey } from '@/modules/hub/categories'

/**
 * The categories worth a row in the sidebar, for every page under the hub's layout.
 *
 * The layout counts them once, over every store: a row that came and went with the reader's store would move the ones
 * under it. A category with a handful of apps is left out until it has a shelf's worth. So are Games, which is a
 * destination of its own. Other, where the catalogue keeps what it could not place, is the last however many it holds.
 */
const VisibleCategories = React.createContext<readonly Category[]>([])

const LISTED: readonly string[] = CATEGORIES.filter((category) => category !== 'games')

const isListed = (id: string): id is Category => LISTED.includes(id)

interface VisibleCategoriesProviderProps {
  /** How many apps each category holds, the fullest first, as the catalogue counts them. */
  categories: readonly CategoryCount[]
  children: React.ReactNode
}

export function VisibleCategoriesProvider(props: VisibleCategoriesProviderProps) {
  const visible = React.useMemo(
    () =>
      props.categories
        .filter((category) => category.count >= CATEGORY_MINIMUM_APPS)
        .map((category) => category.id)
        .filter(isListed)
        .toSorted((a, b) => Number(a === 'other') - Number(b === 'other')),
    [props.categories]
  )

  return <VisibleCategories.Provider value={visible}>{props.children}</VisibleCategories.Provider>
}

export function useVisibleCategories(): readonly Category[] {
  return React.useContext(VisibleCategories)
}

/** The sidebar's Categories group in the reader's words, with the page's own category lit. */
export function useCategoryGroup(current?: string): SidebarGroupItems {
  const nav = useTranslations('hub')
  const words = useTranslations('app')

  return {
    label: nav('categories'),
    items: useVisibleCategories().map((id) => ({
      href: `/categories/${id}`,
      label: words(categoryKey(id)),
      icon: categoryIcon(id),
      current: id === current
    }))
  }
}
