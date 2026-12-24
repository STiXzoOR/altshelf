'use client'

import * as React from 'react'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { usePrefersReducedMotion } from '@altshelf/ui/hooks/use-prefers-reduced-motion'

/**
 * The fill behind the current tab, which moves to the next one as the page changes (redesign §4.4).
 *
 * Every page has a tab bar of its own, so there is no element to move: the browser pictures the old page's fill and the
 * new page's, and nothing else. The page is there at once, live under it. An animation on the fill itself would not do,
 * because Safari paints a flat strip behind its address bar beside a fixed element with something moving in it.
 *
 * A press ends the move, since React holds the next page back until a transition is over.
 */
interface TabSelectionProps {
  placement: 'bottom' | 'top'
}

/** The device each bar is on. The other's is in the document too, and is not drawn. */
const DEVICE = { bottom: 'phone', top: 'tablet' } as const

function finish(): void {
  for (const animation of document.documentElement.getAnimations({ subtree: true })) {
    if ((animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition') === true) {
      animation.finish()
    }
  }
}

export function TabSelection(props: TabSelectionProps) {
  const device = useDeviceClass()
  const isStill = usePrefersReducedMotion()
  const moves = !isStill && device === DEVICE[props.placement]

  return (
    <React.ViewTransition
      name={`tab-selection-${props.placement}`}
      share={moves ? 'tab-selection' : 'none'}
      default='none'
      onShare={() => document.addEventListener('click', finish, { capture: true, once: true })}
    >
      <span
        data-slot='tab-bar-selection'
        aria-hidden='true'
        className='absolute inset-0 -z-10 rounded-full bg-foreground/10'
      />
    </React.ViewTransition>
  )
}
