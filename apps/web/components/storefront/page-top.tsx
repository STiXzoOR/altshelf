'use client'

import * as React from 'react'

/**
 * The colour at the page's very top, for the body to take (`page-edge` in the stylesheet).
 *
 * The body is above everything that knows the colour, so it goes up as a rule on the root. The rule is in the page
 * itself: it is there at the first paint, changes with what gave it, and goes with the page it belongs to. A tab
 * that is kept hidden (`open-tabs.tsx`) has its rule switched off, because a style applies wherever it stands. The colours come from
 * `lib/page-top.ts`, which writes nothing but `oklch()`.
 */
interface PageTopProps {
  light: string
  dark: string
}

export function PageTop(props: PageTopProps) {
  const styleRef = React.useRef<HTMLStyleElement>(null)

  React.useLayoutEffect(() => {
    const style = styleRef.current
    style?.removeAttribute('media')

    return () => style?.setAttribute('media', 'not all')
  }, [])

  return (
    <style
      ref={styleRef}
      data-slot='page-top'
    >{`:root{--page-top:${props.light}}.dark{--page-top:${props.dark}}`}</style>
  )
}
