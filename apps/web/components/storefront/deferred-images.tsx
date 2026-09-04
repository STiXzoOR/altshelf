'use client'

import * as React from 'react'

/**
 * The one observer behind every `deferred-image` on the page.
 *
 * An image from a host the optimiser cannot reach is rendered without a source and gets it here, once its tile is
 * within a short margin of the viewport — what a native store does as a list scrolls. One island for the page
 * rather than one per image: the front carries sixty such icons, and sixty hydrating islands were most of its
 * blocking time. Images that arrive later — the next page of browse, a client navigation — are picked up by the
 * mutation observer. Mounted once, in the locale layout.
 */
const MARGIN = '160px'

const SELECTOR = 'img[data-src]:not([src])'

function reveal(image: HTMLImageElement): void {
  const source = image.dataset['src']
  if (source !== undefined) {
    image.src = source
  }
}

export function DeferredImages() {
  React.useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      for (const image of document.querySelectorAll<HTMLImageElement>(SELECTOR)) {
        reveal(image)
      }
      return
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
      additions.disconnect()
      observer.disconnect()
    }
  }, [])

  return null
}
