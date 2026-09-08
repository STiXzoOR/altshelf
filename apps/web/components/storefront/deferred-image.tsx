/**
 * An image from a host the optimiser cannot reach, loaded only once its tile is near the viewport.
 *
 * `next/image` marks such a host `unoptimized` and the browser fetches the file as published — a megabyte for a
 * 64px tile from some feeds — and a lazy image still loads well below the fold, because a browser's lazy
 * threshold is a screen or more. Fifty rows of that weighed five megabytes on the Apps tab. So the element is
 * rendered without a source, and `deferred-images` — one observer for the page — sets it when the tile is within
 * a short margin of the viewport. A reader without scripts gets the plain image through `noscript`.
 *
 * A server component on purpose: it costs nothing to hydrate, however many there are on a page.
 *
 * The observer mounts in the layout and may give an image its source before the streamed tree around it has
 * hydrated; React then finds a `src` the server did not render and warns. That difference is the whole point of
 * the element, so the warning is suppressed here and nowhere else.
 */
interface DeferredImageProps {
  src: string
  alt: string
  /** The `data-slot` the caller wants on the image, so a tile's own name survives the deferral. */
  slot?: string | undefined
  className?: string | undefined
}

export function DeferredImage(props: DeferredImageProps) {
  return (
    <>
      <img
        data-slot={props.slot ?? 'deferred-image'}
        data-src={props.src}
        alt={props.alt}
        decoding='async'
        suppressHydrationWarning
        className={props.className}
      />
      <noscript>
        <img src={props.src} alt={props.alt} className={props.className} />
      </noscript>
    </>
  )
}
