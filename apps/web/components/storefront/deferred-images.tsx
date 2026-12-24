'use client'

import * as React from 'react'

/**
 * The one observer behind every `deferred-image` on the page, and the one listener behind every image that fails.
 *
 * An image from a host the optimiser cannot reach is rendered without a source and gets it here, once its tile is
 * within a short margin of the viewport — what a native store does as a list scrolls. One island for the page
 * rather than one per image: the front carries sixty such icons, and sixty hydrating islands were most of its
 * blocking time. Images that arrive later — the next page of browse, a client navigation — are picked up by the
 * mutation observer. Mounted once, in the locale layout.
 *
 * An image that fails is marked `data-broken`, and the stylesheet hides it, so the tile and the initial under it
 * show. Chrome paints a broken-image glyph over a decorative image that fails and WebKit a question mark, and a
 * pseudo-element cover — the earlier answer — held in neither reliably (the fifth pass, 2026-09-06). The `error`
 * event does not bubble, so it is caught in the capture phase at the document; an image that failed before this
 * mounted is hidden by `broken-picture-script`, and found here on mount. An image the optimiser could not serve — a format it refuses, a file over its limit
 * — is retried once with the file as published, which is what an unoptimised host gets anyway.
 *
 * An icon that has come is marked `data-loaded`, and the initial behind it goes: a logo with see-through parts would
 * show it.
 */
const MARGIN = '160px'

const SELECTOR = 'img[data-src]:not([src])'

/** The optimiser's route; the file it was asked for is in its `url`. */
const OPTIMISER = '/_next/image'

function reveal(image: HTMLImageElement): void {
  const source = image.dataset['src']
  if (source !== undefined) {
    image.src = source
  }
}

/** The file behind an optimiser address, or nothing for an image that never went through it. */
function published(image: HTMLImageElement): string | undefined {
  const source = image.getAttribute('src')
  if (source === null || !source.startsWith(OPTIMISER)) {
    return undefined
  }

  return new URL(source, window.location.origin).searchParams.get('url') ?? undefined
}

function fail(image: HTMLImageElement): void {
  const raw = published(image)
  if (raw !== undefined && image.dataset['retried'] === undefined) {
    image.dataset['retried'] = ''
    // `broken-picture-script` has marked it already, and this try may do.
    delete image.dataset['broken']
    // The optimiser's candidates would only fail again; the file as published is the one address left to try.
    image.removeAttribute('srcset')
    image.src = raw
    return
  }
  image.dataset['broken'] = ''
}

/** The icons, which have an initial behind them that a picture with see-through parts would show. */
const ICON = '[data-slot="app-icon-image"], [data-slot="source-icon-image"]'

function arrive(image: HTMLImageElement): void {
  if (image.matches(ICON)) {
    image.dataset['loaded'] = ''
  }
}

/** Complete with nothing decoded, and an address it was given: the failure happened before anyone listened. */
function failedAlready(image: HTMLImageElement): boolean {
  return image.complete && image.naturalWidth === 0 && image.getAttribute('src') !== null
}

export function DeferredImages() {
  React.useEffect(() => {
    const onError = (event: Event) => {
      if (event.target instanceof HTMLImageElement) {
        fail(event.target)
      }
    }
    const onLoad = (event: Event) => {
      if (event.target instanceof HTMLImageElement) {
        arrive(event.target)
      }
    }
    const stopListening = () => {
      document.removeEventListener('error', onError, true)
      document.removeEventListener('load', onLoad, true)
    }
    document.addEventListener('error', onError, true)
    document.addEventListener('load', onLoad, true)
    for (const image of document.images) {
      if (failedAlready(image)) {
        fail(image)
      } else if (image.complete && image.naturalWidth > 0) {
        arrive(image)
      }
    }

    if (typeof IntersectionObserver === 'undefined') {
      for (const image of document.querySelectorAll<HTMLImageElement>(SELECTOR)) {
        reveal(image)
      }
      return stopListening
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target instanceof HTMLImageElement) {
            reveal(entry.target)
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin: MARGIN }
    )

    const watch = (root: ParentNode) => {
      for (const image of root.querySelectorAll<HTMLImageElement>(SELECTOR)) {
        observer.observe(image)
      }
    }
    watch(document)

    const additions = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof HTMLImageElement && node.matches(SELECTOR)) {
            observer.observe(node)
          } else if (node instanceof Element) {
            watch(node)
          }
        }
      }
    })
    additions.observe(document.body, { childList: true, subtree: true })

    return () => {
      stopListening()
      additions.disconnect()
      observer.disconnect()
    }
  }, [])

  return null
}
