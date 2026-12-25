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

let coming: ComingPage | undefined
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

/** The reader has asked for something else, or it has come. */
export function forgetComing(): void {
  clearTimeout(late)
  pending?.removeAttribute('data-pending')
  pending = undefined
  set(undefined)
}

export function announce(page: PressedPage & Address): void {
  forgetComing()
  if (withoutLocale(window.location.pathname) === page.href) {
    return
  }
  const show = () => set({ ...page, from: window.location.pathname, scrolled: window.scrollY })
  if (page.kind === 'tab') {
    late = setTimeout(show, LATE_MS)
  } else {
    show()
  }
}

/** Has a link look pressed until its page comes. */
export function markPending(link: HTMLAnchorElement): void {
  forgetComing()
  // Nothing would come to take the mark away.
  if (link.href === window.location.href) {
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
