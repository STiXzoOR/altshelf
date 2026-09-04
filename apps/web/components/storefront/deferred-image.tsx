'use client'

import * as React from 'react'

/**
 * An image from a host the optimiser cannot reach, loaded only once its tile is near the viewport.
 *
 * `next/image` marks such a host `unoptimized` and the browser fetches the file as published — a megabyte for a
 * 64px tile from some feeds — and a lazy image still loads well below the fold, because a browser's lazy
 * threshold is a screen or more. Fifty rows of that weighed five megabytes on the Apps tab. So the source is set
 * only when the tile is within a short margin of the viewport, which is what a native store does as a list
 * scrolls. A reader without scripts gets the plain image through `noscript`, and an environment without the
 * observer loads it outright.
 */
interface DeferredImageProps {
  src: string
  alt: string
  /** The `data-slot` the caller wants on the image, so a tile's own name survives the deferral. */
  slot?: string | undefined
  className?: string | undefined
}

/** How far outside the viewport counts as near: about one row of lockups. */
const MARGIN = '160px'

export function DeferredImage(props: DeferredImageProps) {
  const ref = React.useRef<HTMLImageElement>(null)
  const [near, setNear] = React.useState(false)

  React.useEffect(() => {
    const node = ref.current
    if (near || node === null) {
      return
    }
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: MARGIN }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [near])

  return (
    <>
      <img
        ref={ref}
        data-slot={props.slot ?? 'deferred-image'}
        data-src={props.src}
        src={near ? props.src : undefined}
        alt={props.alt}
        decoding='async'
        className={props.className}
      />
      <noscript>
        <img src={props.src} alt={props.alt} className={props.className} />
      </noscript>
    </>
  )
}
