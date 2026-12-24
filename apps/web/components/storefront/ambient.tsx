'use client'

import * as React from 'react'
import Image from 'next/image'
import { Shelf } from '@/components/storefront/shelf'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * The page wash (redesign §4.3, recipe A) and the strip of cards it follows: the current card's artwork, blurred behind
 * the page's title and the top of its content.
 *
 * It is one island because the two share one fact, which card the strip is on. The cards arrive as children already
 * rendered on the server, so the listings never reach the client.
 *
 * The wash measures against the nearest positioned ancestor, which is the chrome's root, so that it runs under the
 * floating sidebar. Nothing between the two may be positioned.
 *
 * One blurred layer shows at a time. The next card's is ready beside it, and the two change places at once rather than
 * fading, because an opacity that moves over a blurred layer is what a phone drops frames on.
 */
interface AmbientProps {
  /** One picture per card, in the strip's order, or nothing for a card whose artwork must not be painted. */
  artworks: readonly (string | undefined)[]
  /** What the strip is called, for a reader: "Featured". */
  label: string
  children: React.ReactNode
}

/** A wash holds no more detail than this, and a picture this small does not count as the page's largest paint. */
const SIZES = '128px'

/** How many layers either side of the current one exist: the next page's is ready before it is asked for. */
const AROUND = 1

export function Ambient(props: AmbientProps) {
  const [current, setCurrent] = React.useState(0)
  const hasArtwork = props.artworks.some((artwork) => artwork !== undefined)

  return (
    <>
      {hasArtwork ? (
        <div
          data-slot='ambient'
          aria-hidden='true'
          className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-160 overflow-hidden [content-visibility:auto]'
        >
          {props.artworks.map((artwork, index) =>
            artwork === undefined || Math.abs(index - current) > AROUND ? null : (
              <div
                // Layers are positional: the strip's cards never reorder, and two cards may share a picture.
                // eslint-disable-next-line react/no-array-index-key -- see above
                key={index}
                data-slot='ambient-layer'
                data-active={index === current ? '' : undefined}
                className='ambient-layer'
              >
                <Image
                  data-slot='ambient-art'
                  src={artwork}
                  alt=''
                  fill
                  sizes={SIZES}
                  priority={index === 0}
                  unoptimized={!isOptimisableImage(artwork)}
                  suppressHydrationWarning
                  className='ambient-art data-broken:invisible'
                />
                <div data-slot='ambient-overlay' className='ambient-overlay'>
                  <Image
                    data-slot='ambient-overlay-art'
                    src={artwork}
                    alt=''
                    fill
                    sizes={SIZES}
                    priority={index === 0}
                    unoptimized={!isOptimisableImage(artwork)}
                    suppressHydrationWarning
                    className='origin-bottom-right scale-250 object-cover data-broken:invisible'
                  />
                </div>
              </div>
            )
          )}
          <div data-slot='ambient-veil' className='ambient-veil' />
        </div>
      ) : null}
      <Shelf
        label={props.label}
        columns={props.artworks.length === 1 ? 'shelf-cols-1' : 'shelf-cols-1 tablet:shelf-cols-2 desktop:shelf-cols-2'}
        gap='shelf-gap-4'
        dots
        onPageChange={setCurrent}
      >
        {props.children}
      </Shelf>
    </>
  )
}
