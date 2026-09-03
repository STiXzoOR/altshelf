'use client'

import { useIntersectionObserver } from 'usehooks-ts'

/**
 * Whether the large title has scrolled away, so the nav bar can take its place.
 *
 * The caller places `ref` on a zero-height sentinel at the bottom of the large title. When the sentinel leaves the
 * viewport the title has gone with it. An observer answers that without measuring anything; a scroll listener
 * calling `getBoundingClientRect` would force layout on every frame of a flick, which §7.10's budgets cannot
 * absorb.
 */
interface ScrollCollapse {
  /** Attach to the sentinel between the large title and the content. */
  ref: (node?: Element | null) => void
  collapsed: boolean
}

export function useScrollCollapse(): ScrollCollapse {
  const sentinel = useIntersectionObserver({ initialIsIntersecting: true })

  return { ref: sentinel.ref, collapsed: !sentinel.isIntersecting }
}
