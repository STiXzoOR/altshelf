'use client'

import * as React from 'react'
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { usePrefersReducedMotion } from '@altshelf/ui/hooks/use-prefers-reduced-motion'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * `apps.apple.com`'s `shelf-grid` (spec §20.6): a grid that scrolls on the inline axis, and the paddles that page it.
 *
 * The scrolling is the browser's: `overflow-x-auto` with `snap-x snap-mandatory`. `carousel` is deliberately not
 * used, because it is embla and embla replaces native scroll with transforms; on iOS the momentum *is* the
 * affordance. `scroll-area` is not used for the same reason. Both are recorded in `docs/ui-drift/README.md`.
 *
 * A caller that names `columns` — `shelf-cols-*` and `shelf-gap-*` steps per breakpoint, from `globals.css` — gets
 * a `grid-auto-flow: column` grid whose columns are the column's width less the gaps, divided by how many fit, and
 * `rows` deep. The list bleeds 15px on every side so a card's shadow is not clipped; from `lg` it is masked over that
 * bleed so the strip fades at both edges, and two paddles — 28 × 64, rounded at 6, 6px in from the column, on the
 * thick material — page it by one width and fade out when there is nowhere to go. Below `lg` there are no paddles
 * and the strip runs under the page gutter to the screen's edge, as every iOS shelf does. A caller that names no
 * columns — the screenshot strip, whose images have their own widths — keeps the plain flex strip.
 */
interface ShelfProps {
  children: React.ReactNode
  /**
   * What the strip contains, for a reader.
   *
   * It is required because the strip is focusable, and a focusable scrolling region without a name is one more
   * unexplained tab stop. This is also what makes taking the paddles out of the tab order defensible: the reader
   * reaches the content by focusing the strip and using the arrow keys, which is the platform's own behaviour.
   */
  label: string
  /** How many columns fit across, as `shelf-cols-*` steps per breakpoint. */
  columns?: string | undefined
  /** The gap between columns, as `shelf-gap-*` steps per breakpoint. The App Store's 16px, and 20 from `lg`. */
  gap?: string | undefined
  /** How many rows deep the grid is: a lockup shelf is three. */
  rows?: 1 | 2 | 3 | undefined
  /** English defaults because they name a control this component owns, per `docs/patterns/localisation.md`. */
  previousLabel?: string
  nextLabel?: string
  /**
   * `apps.apple.com`'s `pagination-dots` at the card's foot, one per child, from `xl`. The current dot follows the
   * scroll, and pressing one scrolls to that card. Drawn only for more than one child.
   */
  dots?: boolean | undefined
  /** What the dots are called as a group, and what each is called: "Pages", "Page 2". English defaults. */
  pagesLabel?: string
  pageLabel?: (page: number) => string
  /**
   * `gutter`, the default: the strip runs under the gutter and its cards start at it. `hero`: the App Store's
   * hero carousel, full-bleed on a phone; from `sm` its list is padded by the gutter like every other strip — the
   * tablet's card is 524 wide at 285 in the grouping dump, the 554 at 270 being the item's 15px shadow bleed.
   */
  inset?: 'gutter' | 'hero' | undefined
  /** Told which card the strip is on whenever that changes, so something outside the strip can follow it. */
  onPageChange?: ((index: number) => void) | undefined
  className?: string | undefined
}

/**
 * Every strip: the scroll, the snap, no scrollbar, the vertical bleed for shadows, and the horizontal bleed — to
 * the screen's edge under the gutter below `lg` (16px on a phone, 24 from `sm`), the 15px shadow offset with the
 * mask from it.
 */
const STRIP =
  'no-scrollbar -mx-6.25 -my-3.75 snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth px-6.25 py-3.75 scroll-px-6.25 motion-reduce:scroll-auto lg:shelf-bleed lg:shelf-mask *:snap-start'

/**
 * `.shelf-grid-nav__arrow`: `rgba(246,246,246,.48)` under `saturate(190%) blur(60px)`, the quinary ground under the
 * pointer and the quaternary pressed, the glyph in the secondary label, 250ms linear, and nothing at all when the
 * strip cannot go that way.
 */
const PADDLE =
  'absolute top-1/2 z-10 hidden h-16 w-7 -translate-y-1/2 items-center justify-center rounded-sm bg-card/50 text-muted-foreground opacity-0 backdrop-material-thick transition-[background-color,color,opacity] duration-250 ease-linear outline-none group-hover/shelf:not-disabled:opacity-100 group-focus-within/shelf:not-disabled:opacity-100 hover:bg-muted focus-visible:opacity-100 focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary active:text-foreground disabled:cursor-default disabled:opacity-0 motion-reduce:transition-none lg:flex dark:bg-popover/50'

const ROWS = { 1: 'shelf-rows-1', 2: 'shelf-rows-2', 3: 'shelf-rows-3' } as const

/** `--grid-column-gap-*`: 10px between columns below `lg` and 20 from it (the Apps dump at 390, 834 and 1440). */
const GAP = 'shelf-gap-2.5 lg:shelf-gap-5'

/** `.pagination-dots__list`: at most seven 20px dots in view, the list 160 wide and scrolled to keep the current one in. */
const DOTS_IN_VIEW = 7
const DOT = 20

const defaultPageLabel = (page: number): string => `Page ${page}`

export function Shelf(props: ShelfProps) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [current, setCurrent] = React.useState(0)
  const [edges, setEdges] = React.useState({ start: true, end: true })
  const count = React.Children.count(props.children)
  const dots = props.dots === true && count > 1
  const dotsRef = React.useRef<HTMLDivElement>(null)
  // Which dot the 160px window starts on: the current dot kept in the middle where it can be, as the App Store's
  // list scrolls, so the dots at the window's edges are the ones that shrink.
  const window = Math.max(0, Math.min(current - Math.floor(DOTS_IN_VIEW / 2), count - DOTS_IN_VIEW))

  // Assigned rather than `scrollTo`, which jsdom lacks; the list's `scroll-smooth` makes the assignment glide.
  React.useEffect(() => {
    if (dotsRef.current !== null) {
      dotsRef.current.scrollLeft = window * DOT
    }
  }, [window])

  /** The disc's scale: .45, and .3 at the window's edge when more dots lie beyond it, as iOS's page control. */
  const scaleOf = (index: number): string => {
    const beyondStart = window > 0 && index === window
    const beyondEnd = window + DOTS_IN_VIEW < count && index === window + DOTS_IN_VIEW - 1
    return beyondStart || beyondEnd ? 'scale-30' : 'scale-45'
  }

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

  // The current dot and the paddles' states are read off the scroll rather than kept beside it: a swipe, a
  // paddle and a dot all move the strip, and the strip is the one thing that knows where it is. `disabled` when
  // there is nowhere to go is the App Store's own contract, which fades the paddle to nothing.
  const onPageChange = props.onPageChange
  React.useEffect(() => {
    const list = listRef.current
    if (list === null) {
      return
    }
    let reported: number | undefined
    const follow = () => {
      const width = Math.max(1, list.clientWidth)
      const index = Math.round(list.scrollLeft / width)
      setCurrent(index)
      setEdges({ start: list.scrollLeft <= 0, end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1 })
      if (index !== reported) {
        reported = index
        onPageChange?.(index)
      }
    }
    follow()
    list.addEventListener('scroll', follow, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(follow)
    observer?.observe(list)
    return () => {
      list.removeEventListener('scroll', follow)
      observer?.disconnect()
    }
  }, [count, onPageChange])

  return (
    // `flow-root`, so the list's negative margins stay inside this box rather than collapsing through it: the dots
    // and the paddles are placed against the cards' own edges, not 15px outside them.
    <div data-slot='shelf' className={cn('group/shelf relative flow-root', props.className)}>
      <button
        type='button'
        data-slot='shelf-arrow'
        data-direction='previous'
        tabIndex={-1}
        aria-label={props.previousLabel ?? 'Scroll back'}
        disabled={edges.start}
        onClick={() => page(-1)}
        className={cn(PADDLE, 'left-1.5')}
      >
        <Icon icon={ArrowLeft01Icon} size={20} strokeWidth={2} />
      </button>
      <div
        ref={listRef}
        data-slot='shelf-list'
        // A scrolling region has to be reachable from a keyboard, or its content is only reachable by pointer.
        // axe calls this `scrollable-region-focusable`, and it is the reason the paddles can stay out of the order.
        tabIndex={0}
        role='group'
        aria-label={props.label}
        className={cn(
          STRIP,
          props.inset === 'hero' && 'px-0 scroll-px-0 sm:px-6.25 sm:scroll-px-6.25',
          props.columns === undefined
            ? 'flex gap-3 lg:gap-5'
            : cn('grid grid-flow-col gap-y-6 *:min-w-0', props.gap ?? GAP, ROWS[props.rows ?? 1], props.columns)
        )}
      >
        {props.children}
      </div>
      {dots ? (
        <div
          data-slot='shelf-dots'
          role='group'
          aria-label={props.pagesLabel ?? 'Pages'}
          // `.pagination-dots.on-dark-background`: from `xl` only, white .25 on the material, 3 × 6, centred with its
          // foot 13px above the card's (the grouping dump: 26 tall at 501 in a card of 540).
          className='absolute bottom-3.25 left-1/2 z-10 hidden -translate-x-1/2 rounded-full bg-white/25 px-1.5 py-0.75 backdrop-material xl:flex'
        >
          <div
            ref={dotsRef}
            data-slot='shelf-dots-list'
            className='no-scrollbar flex max-w-40 overflow-hidden scroll-smooth motion-reduce:scroll-auto'
          >
            {Array.from({ length: count }, (_, index) => (
              <button
                key={index}
                type='button'
                data-slot='shelf-dot'
                aria-label={(props.pageLabel ?? defaultPageLabel)(index + 1)}
                aria-current={index === current ? 'true' : undefined}
                onClick={() => pageTo(index)}
                // `.pagination-dots__dot`: a 20px target whose 20px disc is scaled to 0.45 — the App Store's 9px dot
                // with the finger's target around it.
                className='group/dot grid size-5 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/60'
              >
                <span
                  aria-hidden='true'
                  className={cn(
                    'size-5 rounded-full transition-[transform,background-color] duration-100 motion-reduce:transition-none',
                    scaleOf(index),
                    index === current ? 'bg-white' : 'bg-white/30 group-hover/dot:bg-white/40'
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <button
        type='button'
        data-slot='shelf-arrow'
        data-direction='next'
        tabIndex={-1}
        aria-label={props.nextLabel ?? 'Scroll forward'}
        disabled={edges.end}
        onClick={() => page(1)}
        className={cn(PADDLE, 'right-1.5')}
      >
        <Icon icon={ArrowRight01Icon} size={20} strokeWidth={2} />
      </button>
    </div>
  )
}
