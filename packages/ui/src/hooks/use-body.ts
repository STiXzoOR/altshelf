'use client'

import { useSyncExternalStore } from 'react'

const never = () => () => {}
const body = () => document.body
const nothing = () => undefined

/**
 * Where a popup renders: the end of the page, and nowhere before the page has hydrated.
 *
 * UI SDK renders a popup where it is written unless it is given a container, and the browser's top layer then lifts
 * it out of the layout but not out of the tree: a press inside it still bubbles through the link or the row that
 * opened it, and the row's own `> *` rules still reach it. Every popup here goes to the body instead. The server
 * has none, so the first client render agrees with it and the popup arrives on the next.
 */
export function useBody(): HTMLElement | undefined {
  return useSyncExternalStore(never, body, nothing)
}
