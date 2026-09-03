'use client'

import { useMediaQuery } from 'usehooks-ts'

/**
 * The three viewport ranges, as three non-overlapping media queries.
 *
 * This replaces the registry's `use-mobile`, which exports only `useIsMobile` at 768px. §8.2 records why that is
 * wrong here: a drawer is a phone affordance, and an iPad in portrait is exactly 768px, so the registry's
 * breakpoint puts a phone sheet on a tablet.
 *
 * The `.98` is deliberate. A plain `(max-width: 639px)` beside `(min-width: 640px)` leaves a gap that real devices
 * land in — a 639.5px viewport matches neither — and the symptom is a component that renders no shell at all.
 *
 * `initializeWithValue: false` for the same reason `use-preference` uses it: the server has no viewport, so the
 * first client render must agree with it and correct on mount rather than during hydration.
 */

const OPTIONS = { initializeWithValue: false }

const MOBILE = '(max-width: 639.98px)'
const TABLET = '(min-width: 640px) and (max-width: 1023.98px)'
const BELOW_DESKTOP = '(max-width: 1023.98px)'

/** Phones. Below 640px, where a modal is a drawer. */
export function useIsMobile(): boolean {
  return useMediaQuery(MOBILE, OPTIONS)
}

/** Tablets. 640px up to but not including 1024px: a centred dialog, but the sidebar is still off-canvas. */
export function useIsTablet(): boolean {
  return useMediaQuery(TABLET, OPTIONS)
}

/** Anything narrower than the desktop layout, which is the union of the two above. */
export function useIsBelowDesktop(): boolean {
  return useMediaQuery(BELOW_DESKTOP, OPTIONS)
}
