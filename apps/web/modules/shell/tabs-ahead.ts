'use client'

import * as React from 'react'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { usePathname, useRouter } from '@/i18n/navigation'
import { whenIdle } from '@/lib/when-idle'
import { SEARCH_HREF, TAB_HREFS } from '@/modules/shell/tabs'

/** Chromium's own, and in no list of types. Safari has none, and a reader who saves data there is not known. */
interface Connection {
  saveData?: boolean
}

const savesData = (): boolean => (navigator as Navigator & { connection?: Connection }).connection?.saveData === true

/** Runs it once the page is on the screen, at once where it is, and returns what takes that back. */
function whenVisible(run: () => void): () => void {
  if (document.visibilityState === 'visible') {
    run()
    return () => {}
  }
  const waiting = new AbortController()
  document.addEventListener(
    'visibilitychange',
    () => {
      waiting.abort()
      run()
    },
    { signal: waiting.signal }
  )
  return () => waiting.abort()
}

/** The start page last: a visit mostly begins there. */
const IN_TURN = [...TAB_HREFS.slice(1), SEARCH_HREF, ...TAB_HREFS.slice(0, 1)]

/**
 * Has the tabs fetched before the reader taps one (ADR 0051): whole, because of a page that is made per request the
 * router has only the frame otherwise, and one in each idle moment, so that none is in the way of the page they are on.
 */
export function useTabsAhead(): void {
  const router = useRouter()
  const pathname = usePathname()
  // A desktop has a sidebar in place of the bar, whose links are the router's own to fetch.
  const hasBar = useDeviceClass() !== 'desktop'
  const last = React.useRef<string>(undefined)

  React.useEffect(() => {
    const left = last.current
    last.current = pathname
    if (!hasBar || savesData()) {
      return undefined
    }
    // The router still has the page that was left, and forgets that it may use it unless it is asked for: a tap back would
    // fetch it anew. In its turn below that came too late on a slow phone. It asks the network for nothing.
    if (left !== undefined && left !== pathname && IN_TURN.includes(left)) {
      router.prefetch(left, { kind: 'full' })
    }
    // Anew at every page: the router fetches nothing of the one it is at, and answers from what it has for the others.
    let stop = () => {}
    const fetchFrom = (index: number) => {
      const href = IN_TURN[index]
      if (href !== undefined) {
        stop = whenIdle(() => {
          router.prefetch(href, { kind: 'full' })
          fetchFrom(index + 1)
        })
      }
    }
    // A tab in the background is one that may never be looked at.
    const forgetWaiting = whenVisible(() => fetchFrom(0))

    return () => {
      forgetWaiting()
      stop()
    }
  }, [router, hasBar, pathname])
}
