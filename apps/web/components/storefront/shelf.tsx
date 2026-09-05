'use client'

import * as React from 'react'
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { usePrefersReducedMotion } from '@altshelf/ui/hooks/use-prefers-reduced-motion'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * A horizontal strip that snaps, and the arrows that page it on a pointer device.
 *
 * The scrolling is the browser's: `overflow-x-auto` with `snap-x snap-mandatory`. `carousel` is deliberately not
 * used, because it is embla and embla replaces native scroll with transforms; on iOS the momentum *is* the
 * affordance. `scroll-area` is not used for the same reason. Both are recorded in `docs/ui-drift/README.md`.
 *
 * apps.apple.com shows whole cards across its column and clips the next one hard at the column's edge; it does not
 * fade it. So the strip carries no mask, and a caller that names `columns` — `shelf-cols-*` steps per breakpoint,
 * from `globals.css` — gets a grid whose columns are the column's width less the gaps, divided by how many fit.
 * Below `lg` the strip runs under the page gutter to the screen's edge, as every iOS shelf does, and snaps back to
 * the gutter; its gap there is the gutter's own width, so the next card starts at the screen's edge rather than a
 * sliver before it. A caller that names no columns — the screenshot strip, whose images have their own widths —
 * keeps the plain flex strip.
 *
 * The arrows sit in the gutter beside the column, off the cards, and appear on hover as the App Store's do.
 */
interface ShelfProps {
  children: React.ReactNode
  /**
   * What the strip contains, for a reader.
   *
   * It is required because the strip is focusable, and a focusable scrolling region without a name is one more
   * unexplained tab stop. This is also what makes taking the arrows out of the tab order defensible: the reader
   * reaches the content by focusing the strip and using the arrow keys, which is the platform's own behaviour.
   */
  label: string
  /** How many columns fit across, as `shelf-cols-*` steps per breakpoint: `'shelf-cols-1 lg:shelf-cols-3'`. */
  columns?: string | undefined
  /** English defaults because they name a control this component owns, per `docs/patterns/localisation.md`. */
  previousLabel?: string
  nextLabel?: string
  className?: string | undefined
}

/** Every strip: the scroll, the snap, the bleed to the screen edge below `lg`, no scrollbar. */
const STRIP =
  'no-scrollbar -mx-4 snap-x snap-mandatory overflow-x-auto scroll-smooth px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:px-0 lg:scroll-px-0 *:snap-start'

const ARROW =
  'absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full opacity-0 shadow-md transition-opacity group-hover/shelf:opacity-100 focus-visible:opacity-100 lg:inline-flex'

export function Shelf(props: ShelfProps) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()

  function page(direction: 1 | -1): void {
    const list = listRef.current
    if (list === null) {
      return
    }
    list.scrollBy({ left: direction * list.clientWidth, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }

  return (
    <div data-slot='shelf' className={cn('group/shelf relative', props.className)}>
      <Button
        data-slot='shelf-arrow'
        data-direction='previous'
        variant='outline'
        size='icon-sm'
        tabIndex={-1}
        aria-label={props.previousLabel ?? 'Scroll back'}
        onClick={() => page(-1)}
        className={cn(ARROW, '-left-9')}
      >
        <Icon icon={ArrowLeft01Icon} size={18} strokeWidth={2} />
      </Button>
      <div
        ref={listRef}
        data-slot='shelf-list'
        // A scrolling region has to be reachable from a keyboard, or its content is only reachable by pointer.
        // axe calls this `scrollable-region-focusable`, and it is the reason the arrows can stay out of the order.
        tabIndex={0}
        role='group'
        aria-label={props.label}
        className={cn(
          STRIP,
          props.columns === undefined
            ? 'flex gap-4 sm:gap-6'
            : cn('grid grid-flow-col shelf-gap-4 *:min-w-0 sm:shelf-gap-6', props.columns)
        )}
      >
        {props.children}
      </div>
      <Button
        data-slot='shelf-arrow'
        data-direction='next'
        variant='outline'
        size='icon-sm'
        tabIndex={-1}
        aria-label={props.nextLabel ?? 'Scroll forward'}
        onClick={() => page(1)}
        className={cn(ARROW, '-right-9')}
      >
        <Icon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
      </Button>
    </div>
  )
}
