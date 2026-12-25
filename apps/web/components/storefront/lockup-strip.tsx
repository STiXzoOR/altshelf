'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { Shelf, type ShelfWords } from '@/components/storefront/shelf'
import { whenLifted } from '@/lib/finger'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The columns of `lockup-columns.tsx`, as far as a screen shows them.
 *
 * What is past the edge of a shelf, and there is most of it on a phone, is drawn once the shelf comes near the screen. So
 * a page that a tab leads to stands before its last shelf is made, and one that is opened is smaller by a column of each.
 */

/** An app and where its row leads, for a component that a function cannot be handed to. */
export interface StripRow {
  listing: Listing
  href: string
  /** The publisher's colour as a header paints it, for the head a press shows. */
  ground?: string | undefined
  /** What that header is at its very top. */
  top?: string | undefined
}

interface LockupStripProps {
  rows: readonly StripRow[]
  label: string
  shelfWords: ShelfWords
  columns: string
  gap: string
  getLabel: string
  sourceSlug?: string | undefined
  ranked?: boolean | undefined
  labelWords: Readonly<Record<Label, string>>
  revealLabel?: string | undefined
  className?: string | undefined
}

/** How many rows a column holds. The App Store's number, and a phone's screen worth of rows under a title. */
const ROWS_PER_COLUMN = 3

/** The columns in view, with the one whose edge shows. */
const IN_VIEW = { phone: 2, tablet: 3, desktop: 4 } as const

/** How far from the screen a shelf is drawn whole: half of one, which is more than a finger throws in a frame. */
const NEAR = '50% 0px'

function columnsOf<T>(items: readonly T[]): T[][] {
  const columns: T[][] = []
  for (let index = 0; index < items.length; index += ROWS_PER_COLUMN) {
    columns.push(items.slice(index, index + ROWS_PER_COLUMN))
  }
  return columns
}

export function LockupStrip(props: LockupStripProps) {
  const stripRef = React.useRef<HTMLDivElement>(null)
  const device = useDeviceClass()
  // The server knows no device, and the render that takes its markup over agrees with it.
  const [isServed] = React.useState(useBody() === undefined)
  const [isWhole, setIsWhole] = React.useState(false)
  const columns = columnsOf(props.rows)
  const shown = isWhole ? columns : columns.slice(0, isServed ? IN_VIEW.desktop : IN_VIEW[device])

  React.useEffect(() => {
    const strip = stripRef.current
    if (isWhole || strip === null) {
      return undefined
    }
    let forget = () => {}
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          // In the page before anything else can happen: a finger could land before React's next turn.
          forget = whenLifted(() => flushSync(() => setIsWhole(true)))
        }
      },
      { rootMargin: NEAR }
    )
    observer.observe(strip)

    return () => {
      observer.disconnect()
      forget()
    }
  }, [isWhole])

  return (
    <div ref={stripRef} data-slot='lockup-strip'>
      <Shelf
        label={props.label}
        words={props.shelfWords}
        columns={props.columns}
        gap={props.gap}
        className={props.className}
      >
        {shown.map((column, columnIndex) => (
          <div
            key={column[0]?.listing.app.bundleId ?? columnIndex}
            data-slot='lockup-column'
            className='grid grid-rows-3'
          >
            {column.map((row, rowIndex) => (
              <Lockup
                key={row.listing.app.bundleId}
                listing={row.listing}
                size={56}
                action={<GetButton target={appTarget(row.listing, props.sourceSlug)} label={props.getLabel} />}
                href={row.href}
                sourceSlug={props.sourceSlug}
                ground={row.ground}
                top={row.top}
                rank={props.ranked === true ? columnIndex * ROWS_PER_COLUMN + rowIndex + 1 : undefined}
                rule={rowIndex < column.length - 1}
                labelWords={props.labelWords}
                revealLabel={props.revealLabel}
              />
            ))}
          </div>
        ))}
      </Shelf>
    </div>
  )
}
