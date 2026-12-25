'use client'

import * as React from 'react'

const ID = 'main'

/**
 * A page's main part, where the skip link leads.
 *
 * A tab the reader has left is still in the document, hidden and before the one they are on (`open-tabs.tsx`). The link
 * would lead to the first by that name, so a page gives its name up while it is hidden: that is when its effects end.
 */
export function Main(props: React.ComponentProps<'main'>) {
  const mainRef = React.useRef<HTMLElement>(null)

  React.useLayoutEffect(() => {
    const main = mainRef.current
    main?.setAttribute('id', ID)

    return () => main?.removeAttribute('id')
  }, [])

  return <main {...props} ref={mainRef} id={ID} />
}
