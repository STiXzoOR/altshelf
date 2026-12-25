'use client'

import * as React from 'react'

/**
 * The reader's place after a store switch.
 *
 * The answer to a choice is the page again under another `[store]` (ADR 0048), with every control made anew, so the
 * focus has nothing left to stand on and falls to the body. What opened the picker is remembered by its `data-slot`,
 * and by its name where a page has many of them, for the one page that comes, and in memory alone: it says nothing about
 * the address or about the reader.
 */
let remembered: { slot: string; name: string | null; pathname: string } | undefined

/**
 * Where the focus goes when what was pressed isn't on the page that comes. The switch that stood where Get could not is
 * gone, and Get is there; the one under a list is gone once nothing is left out, and the list is there.
 */
const SUCCESSORS: Readonly<Record<string, string>> = { 'store-switch': 'get-button', 'left-out-switch': 'source-apps' }

/** What stands far down a page, where the page that comes doesn't start. */
const IN_THE_PAGE: ReadonlySet<string | undefined> = new Set(['left-out-switch', 'source-apps'])

/** What opened the overlay an element is in, and what opened the one that is in, until one that stands on the page. */
function openerOf(element: Element): Element | undefined {
  const overlay = element.closest('[role="dialog"], [role="menu"]')

  if (overlay === null) {
    return element
  }
  const opener = document.querySelector(`[aria-controls="${CSS.escape(overlay.id)}"]`)

  return opener === null ? undefined : openerOf(opener)
}

/** Remembers the control a store is being chosen from. To be called while its picker is still there. */
export function rememberOpener(): void {
  const opener = document.activeElement === null ? undefined : openerOf(document.activeElement)
  const slot = opener?.getAttribute('data-slot')

  remembered =
    opener === undefined || slot === undefined || slot === null
      ? undefined
      : { slot, name: opener.getAttribute('aria-label'), pathname: window.location.pathname }
}

/**
 * Gives the focus back, once.
 *
 * Not written inside the effect: there the production build read `remembered` after it was cleared and not before, so
 * nothing was ever given back. `preferences.spec.ts` holds it on a build, where the unit tests cannot.
 */
function returnFocus(): void {
  const place = remembered
  remembered = undefined

  // A reader who has gone somewhere else meanwhile, or taken hold of something, is left there.
  if (place?.pathname !== window.location.pathname || document.activeElement !== document.body) {
    return
  }
  // A sidebar is in the page on every device and drawn on one, so the first by that name may not be the reader's.
  const drawnOf = (slot: string) =>
    [...document.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)].filter((candidate) =>
      candidate.checkVisibility()
    )
  const own = drawnOf(place.slot)
  const successor = SUCCESSORS[place.slot]
  const drawn = own.length > 0 || successor === undefined ? own : drawnOf(successor)
  // A list has a Get in every row. A switcher's name says the store, which has just changed, so its slot has to do.
  const control = drawn.find((candidate) => candidate.getAttribute('aria-label') === place.name) ?? drawn[0]
  // The reader may have read on while the page was on its way.
  control?.focus({ preventScroll: true })

  if (
    control !== undefined &&
    IN_THE_PAGE.has(control.dataset['slot']) &&
    window.scrollY === 0 &&
    control.getBoundingClientRect().top > window.innerHeight / 2
  ) {
    // A list from its heading on, and a button with what it belongs to around it.
    control.scrollIntoView({ block: control.tabIndex < 0 ? 'start' : 'center' })
  }
}

/**
 * Puts the reader back on the page a store switch brings. For the chrome, which every page has one of.
 *
 * In its first frame and not at once: a phone learns its width after it mounts, and a responsive dialog's trigger is made
 * again when it does.
 */
export function useReturnedFocus(): void {
  React.useEffect(() => {
    const frame = requestAnimationFrame(returnFocus)

    return () => cancelAnimationFrame(frame)
  }, [])
}
