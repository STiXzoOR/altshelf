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
  /**
   * Paging dots over the strip's corner, one per child, as the App Store's Apps tab pages its hero. The current
   * dot follows the scroll, and pressing one scrolls to that card. Drawn only for more than one child.
   */
  dots?: boolean | undefined
  /** What the dots are called as a group, and what each is called: "Pages", "Page 2". English defaults. */
  pagesLabel?: string
  pageLabel?: (page: number) => string
  className?: string | undefined
}

/** Every strip: the scroll, the snap, the bleed to the screen edge below `lg`, no scrollbar. */
const STRIP =
  'no-scrollbar -mx-4 snap-x snap-mandatory overflow-x-auto scroll-smooth px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:px-0 lg:scroll-px-0 *:snap-start'

const ARROW =
  'absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full opacity-0 shadow-md transition-opacity group-hover/shelf:opacity-100 focus-visible:opacity-100 lg:inline-flex'

const defaultPageLabel = (page: number): string => `Page ${page}`

export function Shelf(props: ShelfProps) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [current, setCurrent] = React.useState(0)
  const count = React.Children.count(props.children)
  const dots = props.dots === true && count > 1

  function page(direction: 1 | -1): void {
    const list = listRef.current
    if (list === null) {
      return
    }
    list.scrollBy({ left: direction * list.clientWidth, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }

  function pageTo(index: number): void {
    const list = listRef.current
    if (list === null) {
      return
    }
    list.scrollTo({ left: index * list.clientWidth, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }

  // The current dot is read off the scroll rather than kept beside it: a swipe, an arrow and a dot all move the
  // strip, and the strip is the one thing that knows where it is.
  React.useEffect(() => {
    const list = listRef.current
    if (list === null || !dots) {
      return
    }
    const follow = () => setCurrent(Math.round(list.scrollLeft / Math.max(1, list.clientWidth)))
    list.addEventListener('scroll', follow, { passive: true })
    return () => list.removeEventListener('scroll', follow)
  }, [dots])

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
      {dots ? (
        <div
          data-slot='shelf-dots'
          role='group'
          aria-label={props.pagesLabel ?? 'Pages'}
          // From `lg` only: the iOS hero has no dots — a swipe pages it — and a phone's row has the pill where
          // they would sit.
          className='absolute right-6 bottom-4 z-10 hidden gap-0.5 lg:flex'
        >
          {Array.from({ length: count }, (_, index) => (
            <button
              key={index}
              type='button'
              data-slot='shelf-dot'
              aria-label={(props.pageLabel ?? defaultPageLabel)(index + 1)}
              aria-current={index === current ? 'true' : undefined}
              onClick={() => pageTo(index)}
              // A 24px target around an 8px dot, so a finger can hit what the eye reads as a dot.
              className='grid size-6 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-white/50'
            >
              <span
                aria-hidden='true'
                className={cn(
                  'size-2 rounded-full transition-colors duration-200 motion-reduce:transition-none',
                  index === current ? 'bg-white' : 'bg-white/50'
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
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
