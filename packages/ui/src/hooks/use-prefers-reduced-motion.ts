'use client'

import { useMediaQuery } from 'usehooks-ts'

/**
 * Whether the reader has asked their system for less motion.
 *
 * `initializeWithValue: false` keeps the first client render agreeing with the server's, which has no preference
 * to read. It costs one render and removes a hydration mismatch on every page that animates.
 */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)', { initializeWithValue: false })
}
