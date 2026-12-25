'use client'

import * as React from 'react'
import { cn } from '@altshelf/ui/lib/utils'
import { PageTop } from '@/components/storefront/page-top'
import { Shelf, type ShelfDots, type ShelfWords } from '@/components/storefront/shelf'
import type { WashTop } from '@/lib/page-top'

/** What one card's wash is painted from. */
interface Wash {
  /** The card has a picture, which lights its colour. Without one the colour is the whole wash. */
  isLit?: boolean | undefined
  /** The publisher's colour as the `--tint` pair, from `tintStyle`. The stylesheet's own where there is none. */
  tint?: React.CSSProperties | undefined
  /** The colour at the wash's top edge in each scheme, from `washTop`, for behind an iPhone's clock. */
  top?: WashTop | undefined
}

/**
 * The page wash (redesign §4.3, recipe A) and the strip of cards it follows: the current card's colour, lit from its
 * middle, behind the page's title and the top of its content.
 *
 * It is one island because the two share one fact, which card the strip is on. The cards arrive as children already
 * rendered on the server, so the listings never reach the client.
 *
 * The wash measures against the nearest positioned ancestor, which is the chrome's root, so that it runs under the
 * floating sidebar. Nothing between the two may be positioned.
 *
 * One layer shows at a time. The next card's is ready beside it, and the two change places at once. The wash has no
 * picture and no filter: Safari on an iPhone paints it again for a finger that rests on a link, and the page waits.
 */
interface AmbientProps {
  /** One wash per card, in the strip's order, or nothing for a card whose artwork must not be painted. */
  washes: readonly (Wash | undefined)[]
  /** What the strip is called, for a reader: "Featured". */
  label: string
  words: ShelfWords
  dots: ShelfDots
  children: React.ReactNode
}

/** How many layers either side of the current one exist: the next page's is ready before it is asked for. */
const AROUND = 1

export function Ambient(props: AmbientProps) {
  const [current, setCurrent] = React.useState(0)
  const top = props.washes[current]?.top
  const hasWash = props.washes.some((wash) => wash !== undefined)

  return (
    <>
      {top === undefined ? null : <PageTop {...top} />}
      {hasWash ? (
        <div
          data-slot='ambient'
          aria-hidden='true'
          className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-160 overflow-hidden [content-visibility:auto]'
        >
          {props.washes.map((wash, index) =>
            wash === undefined || Math.abs(index - current) > AROUND ? null : (
              <div
                // Layers are positional: the strip's cards never reorder, and two cards may share a colour.
                // eslint-disable-next-line react/no-array-index-key -- see above
                key={index}
                data-slot='ambient-layer'
                data-active={index === current ? '' : undefined}
                style={wash.tint}
                className='ambient-layer bg-tint'
              >
                {wash.isLit === true ? (
                  <div
                    data-slot='ambient-art'
                    className={cn('absolute inset-0', wash.tint === undefined ? 'ambient-art' : 'ambient-glow')}
                  />
                ) : null}
              </div>
            )
          )}
          <div data-slot='ambient-veil' className='ambient-veil' />
        </div>
      ) : null}
      <Shelf
        label={props.label}
        words={props.words}
        columns={props.washes.length === 1 ? 'shelf-cols-1' : 'shelf-cols-1 tablet:shelf-cols-2 desktop:shelf-cols-2'}
        gap='shelf-gap-4'
        dots={props.dots}
        onPageChange={setCurrent}
      >
        {props.children}
      </Shelf>
    </>
  )
}
