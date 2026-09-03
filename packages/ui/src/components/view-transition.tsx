'use client'

import * as React from 'react'

/**
 * React's view transition, where React has one.
 *
 * `unstable_ViewTransition` is exactly as stable as its name says: it is absent from some builds and may be
 * renamed. Rendering `undefined` as an element type throws "Element type is invalid", which in a jsdom suite means
 * every test that mounts a page fails for a reason that has nothing to do with the page, and in the browser means
 * a blank screen.
 *
 * So the fallback is the children themselves. A transition that does not run is a page that does not animate; a
 * transition that throws is a page that does not exist.
 */
interface ViewTransitionProps {
  /**
   * The transition name shared with the element being animated to, as `view-transition-name` in CSS.
   *
   * `| undefined` is explicit because `exactOptionalPropertyTypes` is on: an omitted prop and a prop passed as
   * `undefined` are different types here, and this component forwards whatever it was given.
   */
  name?: string | undefined
  children: React.ReactNode
}

export function ViewTransition(props: ViewTransitionProps) {
  const Transition = (React as { unstable_ViewTransition?: React.ComponentType<ViewTransitionProps> })
    .unstable_ViewTransition

  if (Transition === undefined) {
    return props.children
  }

  return <Transition name={props.name}>{props.children}</Transition>
}
