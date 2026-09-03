'use client'

import * as React from 'react'

/**
 * Whether the large title has scrolled away, so the nav bar can take its place.
 *
 * The sentinel is a zero-height element placed at the bottom of the large title. When it leaves the viewport the
 * title has gone with it. An IntersectionObserver answers that without measuring anything: the alternative, a
 * scroll listener calling `getBoundingClientRect`, forces layout on every frame of a flick, which is the one thing
 * §7.10's budgets cannot absorb.
 *
 * usehooks-ts has `useIntersectionObserver`, but it owns the ref it returns. The caller needs to place this
 * sentinel itself, between the title and the content, so the ref comes in rather than out.
 */
export function useScrollCollapse(sentinel: React.RefObject<HTMLElement | null>): boolean {
  const [collapsed, setCollapsed] = React.useState(false)

  React.useEffect(() => {
    const element = sentinel.current
    if (element === null) {
      return
    }

    const observer = new IntersectionObserver((entries) => {
      const entry = entries.at(-1)
      if (entry !== undefined) {
        setCollapsed(!entry.isIntersecting)
      }
    })
    observer.observe(element)

    return () => observer.disconnect()
  }, [sentinel])

  return collapsed
}
