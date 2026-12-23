'use client'

import { useTranslations } from 'next-intl'
import { useQueryStates } from 'nuqs'
import { Segmented } from '@/components/storefront/segmented'
import { directoryParsers, type TrustFilter } from '@/modules/hub/directory-params'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * The directory's trust filter, bound to `?trust=` (§19.7).
 *
 * The URL is the state: choosing a trust pushes a new address, and the server re-renders the results under it —
 * `shallow: false`, because the directory is read on the server and the filter is a request, not a client-side
 * sort. The page goes back to the first, since page three of "Developer" is not a page of "All".
 */
interface DirectoryFilterProps {
  /** What the address said when the server rendered, so the first paint and the hydrated control agree. */
  value: TrustFilter
  className?: string | undefined
}

export function DirectoryFilter(props: DirectoryFilterProps) {
  const [state, setState] = useQueryStates(directoryParsers, { history: 'push', shallow: false })
  const t = useTranslations('hub')
  const words = useTranslations('source')

  const options: readonly SegmentedOption<TrustFilter>[] = [
    { value: 'all', label: t('trustAll') },
    { value: 'official', label: words('trustOfficial') },
    { value: 'developer', label: words('trustDeveloper') },
    { value: 'community', label: words('trustCommunity') },
    { value: 'unverified', label: words('trustUnverified') }
  ]

  return (
    <Segmented
      label={t('trustFilter')}
      value={state.trust ?? props.value}
      onValueChange={(trust) => void setState({ trust, page: null })}
      options={options}
      className={props.className}
    />
  )
}
