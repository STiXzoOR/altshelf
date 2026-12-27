'use client'

import * as React from 'react'

/**
 * The fill behind the current tab, which slides to the next one as it is pressed (redesign §4.4).
 *
 * It is no view transition since 2026-12-25: React holds the next page back until one is over, and one that begins under a
 * finger can lose the click that follows. The browser's compositor moves it instead, whatever the page does meanwhile.
 *
 * How it moves is written here and nowhere else, because Safari has its say in it: something that slides in a bar that
 * holds still can cost the page what lies behind the address bar (`docs/patterns/design-system.md`).
 */

/** As long as before, and iOS's own curve. */
const SLIDE = { duration: 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }

/**
 * The fill that is on the screen, and its place in the bar. A page that is left brings its bar back to its own tab, out of
 * sight, and what that bar says is no place to slide from. After Search, which lights no tab, there is none either.
 */
let shown: { fill: HTMLElement; place: number } | undefined

const isStill = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A bar of another device is in the page and not drawn, so it has no place to slide from. */
const isDrawn = (fill: HTMLElement): boolean => fill.getClientRects().length > 0

export function TabSelection() {
  const fillRef = React.useRef<HTMLSpanElement>(null)

  React.useLayoutEffect(() => {
    const fill = fillRef.current
    const tab = fill?.closest('li')
    if (fill === null || tab === null || tab === undefined || !isDrawn(fill)) {
      return undefined
    }
    const tabs = [...(tab.parentElement?.children ?? [])]
    const place = tabs.indexOf(tab)
    const from = shown === undefined || shown.place === place ? undefined : tabs[shown.place]
    shown = { fill, place }

    if (from !== undefined && !isStill()) {
      const distance = from.getBoundingClientRect().left - tab.getBoundingClientRect().left
      fill.animate({ translate: [`${distance}px`, '0px'] }, SLIDE)
    }

    return () => {
      // Unless another has taken its place within the same change.
      queueMicrotask(() => {
        if (shown?.fill === fill) {
          shown = undefined
        }
      })
    }
  }, [])

  return (
    <span
      ref={fillRef}
      data-slot='tab-bar-selection'
      aria-hidden='true'
      className='absolute inset-0 -z-10 rounded-full bg-foreground/10'
    />
  )
}
