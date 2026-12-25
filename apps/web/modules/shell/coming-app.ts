'use client'

import * as React from 'react'
import type { Listing } from '@altshelf/constants/catalog'

/**
 * The app whose page the reader has just asked for, as the row they pressed knows it (ADR 0051).
 *
 * The router shows nothing of a page until all of it is there. The row has the icon, the name and what Get needs, which
 * is the page's head, so the layout can show that at the press (`open-tabs.tsx`).
 */
export interface PressedApp {
  href: string
  listing: Listing
  /** The source whose copy the row is of, on that source's page. */
  source?: string | undefined
  /** The publisher's colour as a header paints it, where the row was sent it. */
  ground?: string | undefined
}

export interface ComingApp extends PressedApp {
  /** The page it was pressed on, and how far down that was scrolled. */
  from: string
  scrolled: number
}

let coming: ComingApp | undefined
const listeners = new Set<() => void>()

function set(next: ComingApp | undefined): void {
  if (coming !== next) {
    coming = next
    for (const listener of listeners) {
      listener()
    }
  }
}

export function announceApp(app: PressedApp): void {
  set({ ...app, from: window.location.pathname, scrolled: window.scrollY })
}

/** The reader has asked for something else, or it has come. */
export const forgetComing = (): void => set(undefined)

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useComingApp = (): ComingApp | undefined =>
  React.useSyncExternalStore(
    subscribe,
    () => coming,
    () => undefined
  )

/** What a layout effect compares, outside of a render. */
export const comingNow = (): ComingApp | undefined => coming
