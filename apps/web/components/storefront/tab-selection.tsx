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
 * A page within the same tab has nothing to move, and React would run a transition for it all the same: the fill arrives
 * there without its name, and has it once it is there.
 *
 * A press ends the move, since React holds the next page back until a transition is over.
 */
interface TabSelectionProps {
  placement: 'bottom' | 'top'
  /** Where the tab leads, which tells it from the others. */
  tab: string
}

/** The tab that was lit last. Only an effect writes it, so on the server there is none. */
let lit: string | undefined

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
  const [isNamed, setIsNamed] = React.useState(() => lit !== props.tab)
  const moves = !isStill && device === DEVICE[props.placement]

  React.useEffect(() => {
    lit = props.tab
    setIsNamed(true)
  }, [props.tab])

  return (
    <React.ViewTransition
      name={isNamed ? `tab-selection-${props.placement}` : 'auto'}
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
