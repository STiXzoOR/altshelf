'use client'

import * as React from 'react'
import { GlobalLayoutRouterContext, LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  PathParamsContext,
  SearchParamsContext
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { withoutLocale } from '@/i18n/paths'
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

  return pages.map(({ place }) => (
    <React.Activity key={place.pathname} mode={place.pathname === here.pathname ? 'visible' : 'hidden'}>
      <AtPlace place={place}>{props.children}</AtPlace>
    </React.Activity>
  ))
}
