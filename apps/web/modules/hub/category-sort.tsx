'use client'

import { useTranslations } from 'next-intl'
import { useQueryStates } from 'nuqs'
import { Segmented } from '@/components/storefront/segmented'
import { categoryParsers, type CategorySort } from '@/modules/hub/category-params'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * The order of a category's list, bound to `?sort=`.
 *
 * The URL is the state, and the server answers it, as with the directory's filter. The page goes back to the first: page
 * three by name holds none of the apps of page three by date.
 */
interface CategorySortControlProps {
  /** What the address said when the server rendered, so the first paint and the hydrated control agree. */
  value: CategorySort
  className?: string | undefined
}

export function CategorySortControl(props: CategorySortControlProps) {
  const [state, setState] = useQueryStates(categoryParsers, { history: 'push', shallow: false })
  const t = useTranslations('hub')

  const options: readonly SegmentedOption<CategorySort>[] = [
    { value: 'sources', label: t('sortSources') },
    { value: 'recent', label: t('sortRecent') },
    { value: 'name', label: t('sortName') }
  ]

  return (
    <Segmented
      label={t('sortLabel')}
      value={state.sort ?? props.value}
      onValueChange={(sort) => void setState({ sort, page: null })}
      options={options}
      className={props.className}
    />
  )
}
