'use client'

import { usePreference } from '@/hooks/use-preference'

const KEY = 'recent-searches'
const LIMIT = 6

/** A field holds one line, so no search has a break in it. */
const BREAK = '\n'

interface RecentSearches {
  /** The newest first. */
  recent: readonly string[]
  remember: (query: string) => void
  clear: () => void
}

/**
 * The last few searches a reader sent, on their device and nowhere else.
 *
 * Only a search that is sent is remembered. One that was typed and left is a thought, not a search.
 */
export function useRecentSearches(): RecentSearches {
  const [stored, store] = usePreference<string>(KEY, '')
  // Anything can be in the storage, and a page has to stand it.
  const recent = typeof stored === 'string' && stored !== '' ? stored.split(BREAK) : []

  return {
    recent,
    remember: (query) => {
      const typed = query.trim()
      if (typed === '') {
        return
      }
      const others = recent.filter((other) => other.toLowerCase() !== typed.toLowerCase())
      store([typed, ...others].slice(0, LIMIT).join(BREAK))
    },
    clear: () => store('')
  }
}
