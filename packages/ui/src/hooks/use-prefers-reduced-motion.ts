'use client'

import * as React from 'react'

/**
 * Whether the reader has asked their system for less motion.
 *
 * usehooks-ts ships `useMediaQuery`, which is not used here: it reads the query during the first render, and on the
 * server there is nothing to read, so a reader who prefers reduced motion still sees the first animation before
 * hydration corrects it. The server snapshot below returns `false` and the browser answers immediately on mount,
 * which is the same shape `use-mobile` uses.
 */
const QUERY = '(prefers-reduced-motion: reduce)'

export function usePrefersReducedMotion(): boolean {
  const subscribe = React.useCallback((onChange: () => void) => {
    const list = window.matchMedia(QUERY)
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [])

  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  )
}
