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
 * The scrolling is the browser's: `overflow-x-auto` with `snap-x snap-mandatory`, and `scroll-fade-x` — one of the
 * utilities `shadcn/tailwind.css` ships — for the edges. `carousel` is deliberately not used, because it is embla
 * and embla replaces native scroll with transforms; on iOS the momentum *is* the affordance. `scroll-area` is not
 * used for the same reason. Both are recorded in `docs/ui-drift/README.md`.
 *
 * The caller sizes the columns, with ordinary width utilities on its own children. An earlier draft took
 * `--shelf-col`, `--shelf-gap` and `--shelf-n` as custom properties, which is a second layout system to learn for
 * something `w-44 lg:w-72 shrink-0` already says.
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
  /** English defaults because they name a control this component owns, per `docs/patterns/localisation.md`. */
  previousLabel?: string
  nextLabel?: string
  className?: string
}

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
        className='absolute top-1/2 -left-4 z-10 hidden -translate-y-1/2 rounded-full opacity-0 shadow-md transition-opacity group-hover/shelf:opacity-100 focus-visible:opacity-100 lg:inline-flex'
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
        className='scroll-fade-x no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth lg:gap-6'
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
        className='absolute top-1/2 -right-4 z-10 hidden -translate-y-1/2 rounded-full opacity-0 shadow-md transition-opacity group-hover/shelf:opacity-100 focus-visible:opacity-100 lg:inline-flex'
      >
        <Icon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
      </Button>
    </div>
  )
}
