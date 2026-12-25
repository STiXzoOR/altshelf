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
  const [places, setPlaces] = React.useState<readonly Place[]>([here])
  const known = places.find((place) => place.pathname === here.pathname)

  if (known === undefined) {
    setPlaces([...places.filter(isKept), here])
  } else if (!isSame(known, here)) {
    setPlaces(
      places.filter((place) => place === known || isKept(place)).map((place) => (place === known ? here : place))
    )
  }

  return places.map((place) => (
    <React.Activity key={place.pathname} mode={place.pathname === here.pathname ? 'visible' : 'hidden'}>
      <AtPlace place={place}>{props.children}</AtPlace>
    </React.Activity>
  ))
}
