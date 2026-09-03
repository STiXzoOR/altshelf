'use client'

import { usePreference } from '@altshelf/ui/hooks/use-preference'
import { STORE_FILTERS, type StoreFilter } from '@/modules/shell/preferences'

export { STORE_FILTERS, type StoreFilter }

export function useStore(): [StoreFilter, (value: StoreFilter) => void] {
  return usePreference<StoreFilter>('store', STORE_FILTERS[0] ?? 'all')
}
