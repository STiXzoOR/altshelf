'use client'

import { usePreference } from '@altshelf/ui/hooks/use-preference'

/**
 * Which store's apps the reader wants to see.
 *
 * `pal` and `classic` are the two feed dialects a source can speak; `sidestore` is the client that reads a classic
 * feed but installs differently, and readers filter for it by name rather than by dialect. `all` is the default,
 * because a hub that hides most of itself until you choose is a hub that looks empty.
 */
export type StoreFilter = 'all' | 'pal' | 'classic' | 'sidestore'

export const STORE_FILTERS: readonly StoreFilter[] = ['all', 'pal', 'classic', 'sidestore']

export function useStore(): [StoreFilter, (value: StoreFilter) => void] {
  return usePreference<StoreFilter>('store', 'all')
}
