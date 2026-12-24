'use client'

import * as React from 'react'

/**
 * A press while one page slides over another.
 *
 * The browser draws pictures of the two pages for that third of a second and gives every press to the document, so a tap
 * on the next tab would be lost. This ends the slide at the touch, and hands the press to what is under the finger once
 * the page itself is back. Mounted once, in the locale layout.
 */

/** Further than this and the finger was scrolling. */
const SLOP = 10

/** The page is back within a frame or two of its slide ending. */
const FRAMES = 10

interface Point {
  x: number
  y: number
}

function transitions(): Animation[] {
  // Absent in jsdom, and from no browser that has view transitions.
  const all = (document.documentElement as Partial<Animatable>).getAnimations?.({ subtree: true }) ?? []
  return all.filter((animation) =>
    (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')
  )
}

/** What the browser finds where a picture is: nothing of the page's own. */
const isBare = (target: EventTarget | null) => target === document.documentElement || target === document.body

function press(event: PointerEvent, frames: number): void {
  const target = document.elementFromPoint(event.clientX, event.clientY)
  if (isBare(target) && frames > 0) {
    requestAnimationFrame(() => press(event, frames - 1))
    return
  }
  target?.dispatchEvent(new MouseEvent('click', event))
}

export function PressThrough() {
  React.useEffect(() => {
    let caught: Point | undefined
    let isHandedOn = false

    const onDown = (event: PointerEvent) => {
      caught = undefined
      isHandedOn = false
      if (!isBare(event.target) || event.button !== 0) {
        return
      }
      const running = transitions()
      if (running.length > 0) {
        for (const animation of running) {
          animation.finish()
        }
        caught = { x: event.clientX, y: event.clientY }
      }
    }
    const onUp = (event: PointerEvent) => {
      if (caught !== undefined && Math.hypot(event.clientX - caught.x, event.clientY - caught.y) <= SLOP) {
        isHandedOn = true
        press(event, FRAMES)
      }
      caught = undefined
    }
    const onCancel = () => {
      caught = undefined
    }
    // Where the page came back before the finger left, the browser may have a click of its own for the same press. One
    // from a keyboard has no `detail`.
    const onClick = (event: MouseEvent) => {
      if (isHandedOn && event.isTrusted && event.detail > 0) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('pointerup', onUp, true)
    document.addEventListener('pointercancel', onCancel, true)
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('pointerup', onUp, true)
      document.removeEventListener('pointercancel', onCancel, true)
      document.removeEventListener('click', onClick, true)
    }
  }, [])

  return null
}
