import * as React from 'react'

/**
 * Whether React has taken over the page, and not only what is around it.
 *
 * A page that is kept is in an `Activity` (`open-tabs.tsx`), which React hydrates after the rest. When anything the page
 * could read changes before that, as the device does as soon as there is a screen to ask, React throws the server's
 * markup away and draws the page anew. A press on the old page is lost with it. So what is around the page answers as the
 * server did until the page is here.
 */
let hasArrived = false
let isAwaited = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Called by what draws the page. Its effects come before those of anything around it. */
export function useWaitsForPage(): void {
  React.useLayoutEffect(() => {
    isAwaited = !hasArrived
  }, [])
}

/** Stands in the page, so that its effect is the page's own. */
export function PageArrives(): null {
  React.useLayoutEffect(() => {
    hasArrived = true
    if (isAwaited) {
      isAwaited = false
      for (const listener of listeners) {
        listener()
      }
    }
  }, [])

  return null
}

/** True at once where no page is waited for. */
export function usePageIsHere(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => !isAwaited,
    () => false
  )
}
