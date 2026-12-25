'use client'

import * as React from 'react'
import { GlobalLayoutRouterContext, LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  PathParamsContext,
  SearchParamsContext
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { withoutLocale } from '@/i18n/paths'
import { PageArrives, useWaitsForPage } from '@/lib/page-here'
import { ComingHead } from '@/modules/shell/coming-head'
import { comingNow, type ComingPage, forgetComing, useComingPage } from '@/modules/shell/coming-page'
import { useIsBarKept } from '@/modules/shell/lasting-tab-bar'
import { SEARCH_HREF, TAB_HREFS } from '@/modules/shell/tabs'

/**
 * The tabs the reader has opened, kept in the page (ADR 0051).
 *
 * The router draws a page anew each time it is reached, and drops the one before it. A tab is a thousand elements, which
 * is half a second of an iPhone's time on every tap and every step back. So a tab that is left is hidden instead, and
 * shown again as it was: `Activity` ends its effects meanwhile, and takes it out of the layout and out of what is read
 * aloud.
 *
 * Next does the same with Cache Components on, which this site cannot have (ADR 0044). Its layouts are told where they are
 * by context, so a page that is left goes on being told the place it was left at. A page inside a tab is not kept: there
 * is no end to them, and the stylesheet asks of the document whether it has a product's bar.
 */
interface Place {
  layout: React.ContextType<typeof LayoutRouterContext>
  global: React.ContextType<typeof GlobalLayoutRouterContext>
  pathname: string | null
  search: React.ContextType<typeof SearchParamsContext>
  params: React.ContextType<typeof PathParamsContext>
}

/** An iPhone ends a page that has grown too large, and a tab with its pictures is a lot of one. */
const AT_MOST = 4

/** An open page, and when it was last shown, counted in pages. */
interface OpenPage {
  place: Place
  shown: number
}

const KEPT: ReadonlySet<string> = new Set([...TAB_HREFS, SEARCH_HREF])

const isKept = (place: Place): boolean => place.pathname !== null && KEPT.has(withoutLocale(place.pathname))

const isSame = (one: Place, other: Place): boolean =>
  one.layout === other.layout &&
  one.global === other.global &&
  one.pathname === other.pathname &&
  one.search === other.search &&
  one.params === other.params

interface AtPlaceProps {
  place: Place
  children: React.ReactNode
}

/** Tells what is in it that the router is at this place, whatever place it is at now. */
function AtPlace(props: AtPlaceProps) {
  const place = props.place

  return (
    <PathParamsContext.Provider value={place.params}>
      <PathnameContext.Provider value={place.pathname}>
        <SearchParamsContext.Provider value={place.search}>
          <GlobalLayoutRouterContext.Provider value={place.global}>
            <LayoutRouterContext.Provider value={place.layout}>{props.children}</LayoutRouterContext.Provider>
          </GlobalLayoutRouterContext.Provider>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </PathParamsContext.Provider>
  )
}

/**
 * The page on its way from the page that is shown, and the reader's place on that page meanwhile.
 *
 * The page is hidden under the head, so the document is short and the browser takes it to be at its top. It would come
 * back there, both when the reader changes their mind and with a step back.
 */
function useComing(pathname: string | null, search: Place['search']): ComingPage | undefined {
  const page = useComingPage()
  // A desktop's sidebar is part of the page and would go with it, and before the layout has the bar, so would the bar.
  const isPossible = useDeviceClass() !== 'desktop'
  const isBarKept = useIsBarKept()
  const coming = isPossible && isBarKept && page?.from === pathname ? page : undefined
  const left = React.useRef(new Map<string, number>())
  const isStepBack = React.useRef(false)

  React.useEffect(() => {
    const onStep = () => {
      isStepBack.current = true
      forgetComing()
    }
    window.addEventListener('popstate', onStep)
    window.addEventListener('pageshow', forgetComing)

    return () => {
      window.removeEventListener('popstate', onStep)
      window.removeEventListener('pageshow', forgetComing)
    }
  }, [])

  React.useLayoutEffect(() => {
    if (coming === undefined) {
      return undefined
    }
    const places = left.current
    // It would store the top of the head for the page, and go there after this has put the reader back.
    window.history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)

    return () => {
      if (comingNow() === undefined) {
        window.scrollTo(0, coming.scrolled)
        window.history.scrollRestoration = 'auto'
      } else {
        places.set(coming.from, coming.scrolled)
      }
    }
  }, [coming])

  React.useLayoutEffect(() => {
    const scrolled = left.current.get(pathname ?? '')
    if (scrolled !== undefined) {
      left.current.delete(pathname ?? '')
      if (isStepBack.current) {
        window.scrollTo(0, scrolled)
      }
    }
    if (!isStepBack.current) {
      window.history.scrollRestoration = 'auto'
      return undefined
    }
    isStepBack.current = false
    // The browser looks at this once the step's event is over.
    const over = setTimeout(() => {
      window.history.scrollRestoration = 'auto'
    }, 50)

    return () => clearTimeout(over)
  }, [pathname, search])

  // It has come: another page, or the same one with another query.
  React.useLayoutEffect(() => forgetComing, [pathname, search])

  return coming
}

interface OpenTabProps extends AtPlaceProps {
  isShown: boolean
}

/**
 * One page, drawn again only where something about it has changed.
 *
 * React hydrates what is in an `Activity` after what is around it. When anything reaches it before that, as the device
 * did, React throws the server's markup away and draws the page anew, and a press on the old one is lost with it. The
 * compiler does not keep what a loop makes, so this is by hand.
 */
const OpenTab = React.memo(function OpenTab(props: OpenTabProps) {
  return (
    <React.Activity mode={props.isShown ? 'visible' : 'hidden'}>
      <PageArrives />
      <AtPlace place={props.place}>{props.children}</AtPlace>
    </React.Activity>
  )
})

interface OpenTabsProps {
  /** What a layout is given: the router's outlet, which draws the page its context names. */
  children: React.ReactNode
}

export function OpenTabs(props: OpenTabsProps) {
  const here: Place = {
    layout: React.useContext(LayoutRouterContext),
    global: React.useContext(GlobalLayoutRouterContext),
    pathname: React.useContext(PathnameContext),
    search: React.useContext(SearchParamsContext),
    params: React.useContext(PathParamsContext)
  }
  // In the order they were opened, so that none is moved in the document when another is shown.
  const [pages, setPages] = React.useState<readonly OpenPage[]>([{ place: here, shown: 0 }])
  const known = pages.find((page) => page.place.pathname === here.pathname)

  const latest = Math.max(...pages.map((page) => page.shown))

  if (known === undefined || known.shown !== latest || !isSame(known.place, here)) {
    const shown = { place: here, shown: latest + 1 }
    const others = new Set(
      pages
        .filter((page) => page !== known && isKept(page.place))
        .toSorted((one, other) => other.shown - one.shown)
        .slice(0, isKept(here) ? AT_MOST - 1 : AT_MOST)
    )
    setPages([
      ...pages.flatMap((page) => (page === known ? [shown] : others.has(page) ? [page] : [])),
      ...(known === undefined ? [shown] : [])
    ])
  }

  const coming = useComing(here.pathname, here.search)
  useWaitsForPage()

  return (
    <>
      {pages.map((page) => (
        <OpenTab
          key={page.place.pathname}
          place={page.place}
          isShown={coming === undefined && page.place.pathname === here.pathname}
        >
          {props.children}
        </OpenTab>
      ))}
      {coming === undefined ? null : <ComingHead page={coming} />}
    </>
  )
}
