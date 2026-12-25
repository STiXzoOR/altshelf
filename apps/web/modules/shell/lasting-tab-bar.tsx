'use client'

import * as React from 'react'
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

/** A bar that changes hands under a finger loses its click. */
const isPressed = (): boolean => document.querySelector('[data-slot="tab-bar"] a:active') !== null

interface LastingTabBarProps {
  children: React.ReactNode
}

export function LastingTabBar(props: LastingTabBarProps) {
  useTabsAhead()
  const [bars, setBars] = React.useState<Bars>({})
  const [isDrawing, setIsDrawing] = React.useState(false)
  const tell = React.useCallback((placement: Placement, bar: TabBarProps | undefined) => {
    // The page under the head of one on its way is hidden, and the bar stays as it is.
    if (bar !== undefined || comingNow() === undefined) {
      setBars((before) => ({ ...before, [placement]: bar }))
    }
  }, [])

  // The page is under an `Activity`, which React hydrates after the layout. An update that reaches it before that has
  // React throw the server's markup away and draw the page anew.
  const isPageHere = bars.top !== undefined || bars.bottom !== undefined

  React.useEffect(() => {
    if (!isPageHere) {
      return undefined
    }
    let stop = () => {}
    const take = () => {
      if (isPressed()) {
        stop = whenIdle(take)
      } else {
        setIsDrawing(true)
      }
    }
    stop = whenIdle(take)

    return () => stop()
  }, [isPageHere])

  return (
    <HostContext.Provider value={{ isDrawing, tell }}>
      {/* On either side of the page, as a page has them: an iPad's bar is read before it and an iPhone's after. */}
      {isDrawing && bars.top !== undefined ? <TabBar {...bars.top} /> : null}
      {props.children}
      {isDrawing && bars.bottom !== undefined ? <TabBar {...bars.bottom} /> : null}
    </HostContext.Provider>
  )
}

/** Whether the bar stays when the page goes. */
export const useIsBarKept = (): boolean => React.useContext(HostContext)?.isDrawing === true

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
