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
 * `rows` deep. At every width the strip runs to the edges of the screen, a desktop's sidebar being one, and rests in line
 * with the content, so the next card shows in the gutter (`bleed`): a shelf stands in a page's gutter, and in nothing that
 * clips. Where there is a mouse two paddles — 28 × 64, rounded at 6, 6px in from the column, on glass — page it by the content's width
 * and go away when there is nowhere to go. A caller that names no columns — the screenshot
 * strip, whose images have their own widths — keeps the plain flex strip.
 */
export interface ShelfWords {
  /** What the paddles are called: "Scroll back" and "Scroll forward". */
  previous: string
  next: string
}

export interface ShelfDots {
  /** What the dots are called as a group: "Pages". */
  label: string
  /** What each is called, by its place: "Page 2". Words, because a function cannot be handed over by the server. */
  pages: readonly string[]
}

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
  /** Asked of every caller, so that no page can leave them in English. */
  words: ShelfWords
  /**
   * One dot per child on a pill of glass under the strip. The current dot follows the scroll, and pressing one scrolls
   * to that card. Drawn only for more than one child, and seen only where the strip scrolls.
   */
  dots?: ShelfDots | undefined
  /**
   * Told which card the strip has come to rest on, so something outside it can follow. Not told of the cards it passes:
   * what follows may be a blur, and one for each would be painted while the strip moves.
   */
  onPageChange?: ((index: number) => void) | undefined
  className?: string | undefined
}

/** Every strip: the scroll, the snap, no scrollbar, the way to the screen's edges, and room above and below for shadows. */
const STRIP =
  'bleed no-scrollbar -my-3.75 snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth py-3.75 motion-reduce:scroll-auto *:snap-start'

/**
 * `.shelf-grid-nav__arrow` on glass (redesign §4.2): the glyph in the secondary label, a shade darker under the pointer
 * and pressed, and nothing at all when the strip cannot go that way. It comes and goes by its scale, because opacity
 * is never animated on glass: the frost goes out while it fades.
 */
const PADDLE =
  'absolute top-1/2 z-10 hidden h-16 w-7 -translate-y-1/2 scale-0 items-center justify-center rounded-sm text-muted-foreground material-glass transition-[scale,filter,color] duration-250 ease-linear outline-none group-hover/shelf:not-disabled:scale-100 group-focus-within/shelf:not-disabled:scale-100 hover:brightness-95 focus-visible:scale-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:brightness-90 active:text-foreground disabled:cursor-default disabled:scale-0 motion-reduce:transition-none desktop:flex'

const ROWS = { 1: 'shelf-rows-1', 2: 'shelf-rows-2', 3: 'shelf-rows-3' } as const

/** 16px between columns below `lg`, as approved, and 20 from it (the Apps dump at 1440). */
const GAP = 'shelf-gap-4 lg:shelf-gap-5'

/** At most seven dots in view, 24px apart, the list scrolled to keep the current one in. */
const DOTS_IN_VIEW = 7
const DOT = 24

/** How long without a scroll is a rest. `scrollend` is not in every Safari we support. */
const REST = 100

/** How far one card is from the next, or the strip's own width where nothing has been laid out. */
function stepOf(list: HTMLElement): number {
  const [first, second] = list.children
  const apart = first instanceof HTMLElement && second instanceof HTMLElement ? second.offsetLeft - first.offsetLeft : 0
  return Math.max(1, apart > 0 ? apart : list.clientWidth)
}

/** How much of the strip is in line with the content: its own width without the edges it bleeds into. */
function widthOf(list: HTMLElement): number {
  const style = getComputedStyle(list)
  return list.clientWidth - (Number.parseFloat(style.paddingLeft) || 0) - (Number.parseFloat(style.paddingRight) || 0)
}

export function Shelf(props: ShelfProps) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const prefersReducedMotion = usePrefersReducedMotion()
  const [current, setCurrent] = React.useState(0)
  const [edges, setEdges] = React.useState({ start: true, end: true })
  const count = React.Children.count(props.children)
  const [scrolls, setScrolls] = React.useState(true)
  const dots = count > 1 ? props.dots : undefined
  const dotsRef = React.useRef<HTMLDivElement>(null)
  // Which dot the window starts on: the current dot kept in the middle where it can be, as the App Store's list
  // scrolls, so the dots at the window's edges are the ones that shrink.
  const window = Math.max(0, Math.min(current - Math.floor(DOTS_IN_VIEW / 2), count - DOTS_IN_VIEW))

  // Assigned rather than `scrollTo`, which jsdom lacks; the list's `scroll-smooth` makes the assignment glide.
  // Not as it mounts, where it is there already: to write a scroll position the browser lays the page out first.
  const scrolledTo = React.useRef(0)
  React.useEffect(() => {
    if (dotsRef.current !== null && scrolledTo.current !== window) {
      scrolledTo.current = window
      dotsRef.current.scrollLeft = window * DOT
    }
  }, [window])

  /** A dot is smaller at the window's edge when more lie beyond it, as in iOS's page control. */
  const scaleOf = (index: number): string => {
    const beyondStart = window > 0 && index === window
    const beyondEnd = window + DOTS_IN_VIEW < count && index === window + DOTS_IN_VIEW - 1
    return beyondStart || beyondEnd ? 'scale-60' : 'scale-100'
  }

  function page(direction: 1 | -1): void {
    const list = listRef.current
    if (list === null) {
      return
    }
    list.scrollBy({ left: direction * widthOf(list), behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }

  function pageTo(index: number): void {
    const list = listRef.current
    if (list === null) {
      return
    }
    list.scrollTo({ left: index * stepOf(list), behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }

  // The current dot and the paddles' states are read off the scroll rather than kept beside it: a swipe, a
  // paddle and a dot all move the strip, and the strip is the one thing that knows where it is. `disabled` when
  // there is nowhere to go is the App Store's own contract, which takes the paddle away.
  const onPageChange = props.onPageChange
  React.useEffect(() => {
    const list = listRef.current
    if (list === null) {
      return
    }
    let reported: number | undefined
    let rest: ReturnType<typeof setTimeout> | undefined
    const report = (index: number) => {
      if (index !== reported) {
        reported = index
        onPageChange?.(index)
      }
    }
    const follow = () => {
      const overflows = list.scrollWidth > list.clientWidth
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1
      // With two cards in view the last is reached before it is first in the strip.
      const index = overflows && end ? count - 1 : Math.round(list.scrollLeft / stepOf(list))
      setCurrent(index)
      // A strip that has not been laid out measures nothing, and is taken to scroll.
      setScrolls(overflows || list.clientWidth === 0)
      setEdges({ start: list.scrollLeft <= 0, end })
      clearTimeout(rest)
      if (reported === undefined) {
        report(index)
      } else {
        rest = setTimeout(() => report(index), REST)
      }
    }
    list.addEventListener('scroll', follow, { passive: true })
    // The observer calls once the strip has been laid out, and for one that is far down the page only when it is near.
    // Measured here instead, each strip of a page would have the browser lay it out by itself, off the screen as well.
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(follow)
    observer?.observe(list)
    if (observer === undefined) {
      follow()
    }
    return () => {
      clearTimeout(rest)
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
        aria-label={props.words.previous}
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
          props.columns === undefined
            ? 'flex gap-3 lg:gap-5'
            : cn('grid grid-flow-col gap-y-6 *:min-w-0', props.gap ?? GAP, ROWS[props.rows ?? 1], props.columns)
        )}
      >
        {props.children}
      </div>
      {dots === undefined ? null : (
        <div
          data-slot='shelf-dots'
          role='group'
          aria-label={dots.label}
          // With every card in view there is nothing to page to. Its row stays, or what is under it would jump.
          className={cn(
            'mx-auto mt-3 flex h-7 w-fit items-center rounded-full px-1.5 material-glass',
            !scrolls && 'invisible'
          )}
        >
          <div
            ref={dotsRef}
            data-slot='shelf-dots-list'
            // It clips the dots beyond its window, so its padding holds what a finger needs around the ones in it.
            className='no-scrollbar -my-2.5 flex max-w-43 overflow-hidden scroll-smooth py-2.5 motion-reduce:scroll-auto'
          >
            {Array.from({ length: count }, (_, index) => (
              <button
                key={index}
                type='button'
                data-slot='shelf-dot'
                aria-label={dots.pages[index]}
                aria-current={index === current ? 'true' : undefined}
                onClick={() => pageTo(index)}
                className='group/dot relative grid h-6 min-w-6 shrink-0 place-items-center rounded-full px-1 outline-none after:absolute after:inset-x-0 after:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-ring'
              >
                <span
                  aria-hidden='true'
                  className={cn(
                    // Its width and its colour change at once: moving either lays out and paints the glass every frame.
                    'h-1.75 rounded-full transition-[scale] duration-300 motion-reduce:transition-none',
                    scaleOf(index),
                    index === current
                      ? 'w-4.5 bg-foreground'
                      : 'w-1.75 bg-muted-foreground group-hover/dot:bg-foreground'
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type='button'
        data-slot='shelf-arrow'
        data-direction='next'
        tabIndex={-1}
        aria-label={props.words.next}
        disabled={edges.end}
        onClick={() => page(1)}
        className={cn(PADDLE, 'right-1.5')}
      >
        <Icon icon={ArrowRight01Icon} size={20} strokeWidth={2} />
      </button>
    </div>
  )
}
