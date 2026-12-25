'use client'

import * as React from 'react'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import { withoutLocale } from '@/i18n/paths'

/**
 * The page the reader has just asked for, as what they pressed knows it (ADR 0051).
 *
 * The router shows nothing of a page until all of it is there, and one that is cold takes a second and more. A row has the
 * icon and the name, which is the page's head, and a tab has its title, so the layout shows those meanwhile
 * (`open-tabs.tsx`). What leads somewhere nothing is known of looks pressed until then.
 */
export type PressedPage =
  | {
      kind: 'app'
      listing: Listing
      /** The source whose copy the row is of, on that source's page. */
      source?: string | undefined
      /** The publisher's colour as a header paints it, where the row was sent it. */
      ground?: string | undefined
      /** What that header is at its very top, for the area behind an iPhone's clock. */
      top?: string | undefined
    }
  | { kind: 'source'; source: SourceView }
  | { kind: 'tab'; title: string }

interface Address {
  href: string
}

interface PressedAt {
  /** The page it was pressed on, and how far down that was scrolled. */
  from: string
  scrolled: number
}

export type ComingPage = PressedPage & Address & PressedAt

/** A tab that was fetched or is open comes sooner than this, and its title alone would only flash before it. */
const LATE_MS = 100

/** After this a press asks again, whatever has become of the first. */
const ASKS_AGAIN_MS = 10_000

let coming: ComingPage | undefined
/** What was asked for, and when. */
let asked: { href: string; at: number } | undefined
let late: ReturnType<typeof setTimeout> | undefined
let pending: HTMLElement | undefined
const listeners = new Set<() => void>()

function set(next: ComingPage | undefined): void {
  if (coming !== next) {
    coming = next
    for (const listener of listeners) {
      listener()
    }
  }
}

function forgetAsking(): void {
  asked = undefined
  clearTimeout(late)
  pending?.removeAttribute('data-pending')
  pending = undefined
}

/** The reader has asked for something else, or it has come. */
export function forgetComing(): void {
  forgetAsking()
  set(undefined)
}

/** Notes what a press asks for. Not where the reader is there already: nothing would come to end the wait. */
export function askFor(href: string, address: string): void {
  forgetComing()
  if (address !== window.location.href) {
    asked = { href, at: Date.now() }
  }
}

export function announce(page: PressedPage & Address): void {
  // What is shown of the page asked for before stays until this one's is due, or the page under it would flash.
  forgetAsking()
  if (withoutLocale(window.location.pathname) === page.href) {
    set(undefined)
    return
  }
  asked = { href: page.href, at: Date.now() }
  const show = () => set({ ...page, from: window.location.pathname, scrolled: coming?.scrolled ?? window.scrollY })
  if (page.kind === 'tab') {
    late = setTimeout(show, LATE_MS)
  } else {
    show()
  }
}

/**
 * Whether a page is on its way that a press asks for. The router throws a navigation away for the next one and does not
 * look whether both lead to the same page, so each press of a reader who waits would have them wait from the start
 * (measured in Safari, 2026-12-25).
 */
export const isAskedFor = (href: string): boolean => asked?.href === href && Date.now() - asked.at < ASKS_AGAIN_MS

/** Has a link look pressed until its page comes. */
export function markPending(link: HTMLAnchorElement, href: string): void {
  askFor(href, link.href)
  if (asked === undefined) {
    return
  }
  pending = link
  link.setAttribute('data-pending', '')
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useComingPage = (): ComingPage | undefined =>
  React.useSyncExternalStore(
    subscribe,
    () => coming,
    () => undefined
  )

/** What a layout effect compares, outside of a render. */
export const comingNow = (): ComingPage | undefined => coming
