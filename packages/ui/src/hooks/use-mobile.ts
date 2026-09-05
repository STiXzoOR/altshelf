'use client'

import { useMediaQuery } from 'usehooks-ts'

/**
 * The three viewport ranges, as three non-overlapping media queries.
 *
 * This replaces the registry's `use-mobile`, which exports only `useIsMobile` at 768px. §8.2 records why that is
 * wrong here: a drawer is a phone affordance, and an iPad in portrait is exactly 768px, so the registry's
 * breakpoint puts a phone sheet on a tablet. The lines are the App Store's (ADR 0042, spec §20.1): `sm` at 484px,
 * where `apps.apple.com` puts its sidebar on and its phone chrome off, and `lg` at 1000px, where its shelves take
 * paddles. They are the same numbers as `--breakpoint-sm` and `--breakpoint-lg` in `globals.css`.
 *
 * The `.98` is deliberate. A plain `(max-width: 483px)` beside `(min-width: 484px)` leaves a gap that real devices
 * land in — a 483.5px viewport matches neither — and the symptom is a component that renders no shell at all.
 *
 * `initializeWithValue: false` for the same reason `use-preference` uses it: the server has no viewport, so the
 * first client render must agree with it and correct on mount rather than during hydration.
 */

const OPTIONS = { initializeWithValue: false }

const MOBILE = '(max-width: 483.98px)'
const TABLET = '(min-width: 484px) and (max-width: 999.98px)'
const BELOW_DESKTOP = '(max-width: 999.98px)'

/** Phones. Below 484px, where a modal is a drawer and the chrome is the tab bar. */
export function useIsMobile(): boolean {
  return useMediaQuery(MOBILE, OPTIONS)
}

/** Tablets. 484px up to but not including 1000px: a centred dialog and the sidebar, but no shelf paddles. */
export function useIsTablet(): boolean {
  return useMediaQuery(TABLET, OPTIONS)
}

/** Anything narrower than the desktop layout, which is the union of the two above. */
export function useIsBelowDesktop(): boolean {
  return useMediaQuery(BELOW_DESKTOP, OPTIONS)
}
