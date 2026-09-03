'use client'

import * as React from 'react'
import { usePrefersReducedMotion } from '@altshelf/ui/hooks/use-prefers-reduced-motion'

/**
 * Whether the phone tab bar should be out of the way.
 *
 * It hides once the reader is past the fold and still going down, and returns the moment they turn round — the
 * same contract iOS uses, where the chrome yields to the content but is never more than a flick away.
 *
 * Under `prefers-reduced-motion` it never hides. A control that slides in and out is motion, and §8.2 treats the
 * preference as binding rather than as a hint about decoration.
 *
 * The listener is passive: this hook only ever reads `scrollY`, and a non-passive listener would let it block
 * scrolling on a phone.
 */
const THRESHOLD = 80

export function useTabBarHide(): boolean {
  const [hidden, setHidden] = React.useState(false)
  const reducedMotion = usePrefersReducedMotion()

  React.useEffect(() => {
    if (reducedMotion) {
      setHidden(false)
      return
    }

    let previous = window.scrollY

    const onScroll = () => {
      const current = window.scrollY
      setHidden(current > THRESHOLD && current > previous)
      previous = current
    }

    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [reducedMotion])

  return hidden
}
