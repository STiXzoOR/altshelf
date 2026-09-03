'use client'

import * as React from 'react'

/**
 * The three viewport ranges, as three non-overlapping media queries.
 *
 * This replaces the registry's `use-mobile`, which exports only `useIsMobile` at 768 px. §8.2 records why that is
 * wrong here: a drawer is a phone affordance, and an iPad in portrait is exactly 768 px, so the registry's
 * breakpoint puts a phone sheet on a tablet.
 *
 * The `.98` is deliberate. A plain `(max-width: 639px)` beside `(min-width: 640px)` leaves a gap that real devices
 * land in — a 639.5 px viewport matches neither — and the symptom is a component that renders no shell at all.
 *
 * `matchMedia` rather than `window.innerWidth`: §7 forbids reading layout during render, and a subscription to the
 * query fires only when the answer actually changes rather than on every resize frame.
 */

const MOBILE = '(max-width: 639.98px)'
const TABLET = '(min-width: 640px) and (max-width: 1023.98px)'
const BELOW_DESKTOP = '(max-width: 1023.98px)'

/**
 * Subscribes to one media query.
 *
 * The server and the first client render both report `false`, because there is no viewport to measure until the
 * browser has one. A component that must not flash the wrong shell should render nothing until it has mounted
 * rather than trusting the first value.
 */
function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query]
  )

  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

/** Phones. Below 640 px, where a modal is a drawer. */
export function useIsMobile(): boolean {
  return useMediaQuery(MOBILE)
}

/** Tablets. 640 px up to but not including 1024 px, where a modal is a centred dialog but the sidebar is still off-canvas. */
export function useIsTablet(): boolean {
  return useMediaQuery(TABLET)
}

/** Anything narrower than the desktop layout, which is the union of the two above. */
export function useIsBelowDesktop(): boolean {
  return useMediaQuery(BELOW_DESKTOP)
}
