import * as React from 'react'

/**
 * One page to the next (redesign §4.4): each chrome wraps its page in one, so a page that leaves and a page that comes
 * are two of them, and React runs a view transition once the new one can be drawn.
 *
 * Only a page that is pushed or gone back to by a link is pictured, as `page`; those types are `IntentLink`'s to give.
 * Any other is simply there, and stays the reader's while the tab bar's selection moves. How it moves is the
 * stylesheet's to say. React runs nothing for the browser's own way back, an iPhone's swipe among them.
 */
const PICTURED = { push: 'page', back: 'page', default: 'none' }

interface PageTransitionProps {
  children: React.ReactNode
}

export function PageTransition(props: PageTransitionProps) {
  return (
    <React.ViewTransition enter={PICTURED} exit={PICTURED} default='none'>
      {props.children}
    </React.ViewTransition>
  )
}
