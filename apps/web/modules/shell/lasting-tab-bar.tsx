'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import { TabBar, type TabBarProps } from '@/components/storefront/tab-bar'
import { usePathname } from '@/i18n/navigation'
import { whenIdle } from '@/lib/when-idle'
import { comingNow } from '@/modules/shell/coming-page'
import { useTabsAhead } from '@/modules/shell/tabs-ahead'

/**
 * The tab bar that outlives the page (ADR 0051).
 *
 * A page knows which tab it is in, so the server draws the bar with the page. A page that comes would then replace the bar
 * under the reader's finger, and the click with it, and what moves in the bar would be cut off. So once the first page is
 * idle the layout draws the same bar beside the page, where it stays, and each page only says what is in it.
 */
type Placement = TabBarProps['placement']
type Bars = Partial<Record<Placement, TabBarProps>>

interface Host {
  /** Whether the layout draws the bars, and a page none. */
  isDrawing: boolean
  /** A page says what its bar holds, and takes it back when it goes. */
  tell: (placement: Placement, bar: TabBarProps | undefined) => void
}

const HostContext = React.createContext<Host | undefined>(undefined)

/** Apart from the host, which is another with every bar: a page that read it to draw its bar would never be done. */
const HoldContext = React.createContext<((isInUse: boolean) => void) | undefined>(undefined)

const stopsOf = (bar: Element | null | undefined): HTMLElement[] => [
  ...(bar?.querySelectorAll<HTMLElement>('a[href], button') ?? [])
]

/** Makes the change, and puts a reader who was at the bar at the same place of the one that is there now. */
function keepingFocus(change: () => void): void {
  const focused = document.activeElement
  const bar = focused?.closest<HTMLElement>('[data-slot="tab-bar"]')
  const at = focused instanceof HTMLElement ? stopsOf(bar).indexOf(focused) : -1
  change()

  if (at !== -1) {
    const next = document.querySelector(`[data-slot="tab-bar"][data-placement="${bar?.dataset['placement'] ?? ''}"]`)
    stopsOf(next)[at]?.focus({ preventScroll: true })
  }
}

interface LastingTabBarProps {
  children: React.ReactNode
}

export function LastingTabBar(props: LastingTabBarProps) {
  useTabsAhead()
  const [bars, setBars] = React.useState<Bars>({})
  const [isDrawing, setIsDrawing] = React.useState(false)
  const [isInUse, setIsInUse] = React.useState(false)
  const tell = React.useCallback((placement: Placement, bar: TabBarProps | undefined) => {
    // The page under the head of one on its way is hidden, and the bar stays as it is.
    if (bar !== undefined || comingNow() === undefined) {
      setBars((before) => ({ ...before, [placement]: bar }))
    }
  }, [])

  // The page is under an `Activity`, which React hydrates after the layout. An update that reaches it before that has
  // React throw the server's markup away and draw the page anew.
  const isPageHere = bars.top !== undefined || bars.bottom !== undefined

  // The page's bar takes along what it has opened, so it stays for as long as that is there.
  const isReady = isPageHere && !isInUse && !isDrawing

  React.useEffect(() => {
    if (!isReady) {
      return undefined
    }
    // In the page before anything else can happen: a finger could land before React's next turn.
    return whenIdle(() => keepingFocus(() => flushSync(() => setIsDrawing(true))))
  }, [isReady])

  return (
    <HoldContext.Provider value={setIsInUse}>
      <HostContext.Provider value={{ isDrawing, tell }}>
        {/* On either side of the page, as a page has them: an iPad's bar is read before it and an iPhone's after. */}
        {isDrawing && bars.top !== undefined ? <TabBar {...bars.top} /> : null}
        {props.children}
        {isDrawing && bars.bottom !== undefined ? <TabBar {...bars.bottom} /> : null}
      </HostContext.Provider>
    </HoldContext.Provider>
  )
}

/** Whether the bar stays when the page goes. */
export const useIsBarKept = (): boolean => React.useContext(HostContext)?.isDrawing === true

/** For what a bar opens: says that it is in use, and the bar stays as it is until it says otherwise. */
export const useHoldBar = (): ((isInUse: boolean) => void) | undefined => React.useContext(HoldContext)

/** A page's tab bar: its own until the layout has one, and after that what the layout's says. */
export function PageTabBar(props: TabBarProps) {
  const at = usePathname()
  const host = React.useContext(HostContext)
  const tell = host?.tell
  const placement = props.placement

  React.useLayoutEffect(() => tell?.(placement, { ...props, at }), [tell, placement, props, at])
  React.useLayoutEffect(() => () => tell?.(placement, undefined), [tell, placement])

  return host?.isDrawing === true ? null : <TabBar {...props} at={at} />
}
