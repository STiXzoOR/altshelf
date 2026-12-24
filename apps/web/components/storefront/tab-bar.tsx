import type * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * iOS 26's floating tab bar (redesign §7.1): a glass capsule holding the site's destinations, with Search as a round
 * glass button of its own beside it. At the foot of an iPhone each tab is a glyph over its word; across the top of an
 * iPad it is the word alone, and the button for the sidebar stands at the start.
 *
 * The current tab is a plain fill inside the capsule, never a second pane of glass. Its word stays in the label colour
 * and says it is current in its weight, because the key colour is short of AA as a word on glass; the glyph carries the
 * key colour.
 *
 * While a page slides the bar holds still, and the fill moves from tab to tab, each by a view-transition name
 * (`globals.css`). The names are on the glass and never around it, where they would put its frost out.
 *
 * It places itself and nothing more. Which device it is on is the caller's to say, through `className`.
 */
export interface TabLink {
  href: string
  label: string
  current: boolean
}

export interface TabItem extends TabLink {
  icon: IconSvgElement
}

interface TabBarProps {
  placement: 'bottom' | 'top'
  tabs: readonly TabItem[]
  search: TabLink
  /** The button that opens the sidebar, at the start of the bar across the top. */
  sidebarToggle?: React.ReactNode
  /** The landmark's name. */
  label: string
  className?: string | undefined
}

/**
 * The foot's bar stands 14px over a square screen's edge and 8px into a home indicator's inset, where iOS draws it, and
 * its sides are the page's gutter, which has a notch in it.
 *
 * Its step is 4px at most, so it keeps its size as iOS's own does while a reader's text grows, and its shadow ends in
 * the 14px under it: a fixed box is cut where Safari's toolbar begins, and the page goes on beneath that.
 *
 * The top's is as wide as the screen, so it leaves the pointer to the page wherever it draws nothing.
 */
const PLACEMENT = {
  bottom:
    '[--spacing:min(0.25rem*var(--rem-scale),4px)] [--material-drop:2px_12px] inset-x-(--gutter) bottom-[max(var(--spacing)*3.5,calc(env(safe-area-inset-bottom)-var(--spacing)*2))] mx-auto max-w-110 gap-2.5',
  top: 'pointer-events-none inset-x-0 top-[max(var(--spacing)*5,env(safe-area-inset-top))] justify-center gap-3 *:pointer-events-auto'
}

const CAPSULE = { bottom: 'h-15.5 min-w-0 flex-1', top: 'h-12 gap-0.5' }

const TAB = {
  // The footnote's size until it stops fitting.
  bottom: 'h-13.5 flex-col justify-center gap-0.5 text-[length:min(0.625rem*var(--rem-scale),12px)] leading-[1.2]',
  // 40px drawn, 44 to the finger.
  top: "h-10 px-4.5 text-body after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']"
}

const FOCUS = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/30'

export function TabBar(props: TabBarProps) {
  const isBottom = props.placement === 'bottom'

  return (
    <nav
      data-slot='tab-bar'
      data-placement={props.placement}
      aria-label={props.label}
      className={cn('fixed z-40 flex items-center', PLACEMENT[props.placement], props.className)}
    >
      {props.sidebarToggle === undefined ? null : (
        <div data-slot='tab-bar-toggle' className='absolute start-6'>
          {props.sidebarToggle}
        </div>
      )}

      <ul
        data-slot='tab-bar-tabs'
        className={cn(
          'flex items-center rounded-full px-1 [view-transition-class:bar] pushed:[view-transition-name:tab-bar] material-bar',
          CAPSULE[props.placement]
        )}
      >
        {props.tabs.map((tab) => (
          <li key={tab.href} className={cn(isBottom && 'min-w-0 flex-1')}>
            <Link
              href={tab.href}
              aria-current={tab.current ? 'page' : undefined}
              data-slot='tab-bar-tab'
              className={cn(
                'relative isolate flex items-center rounded-full whitespace-nowrap text-foreground',
                TAB[props.placement],
                tab.current ? 'font-semibold' : 'font-medium',
                FOCUS
              )}
            >
              {tab.current ? (
                <span
                  data-slot='tab-bar-selection'
                  aria-hidden='true'
                  className='absolute inset-0 -z-10 rounded-full bg-foreground/10 [view-transition-name:tab-selection] motion-reduce:transition-none'
                />
              ) : null}
              {isBottom ? (
                <Icon
                  icon={tab.icon}
                  size={24}
                  strokeWidth={tab.current ? 2 : 1.7}
                  {...(tab.current ? { className: 'text-primary' } : {})}
                />
              ) : null}
              <span data-slot='tab-bar-label'>{tab.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href={props.search.href}
        aria-label={props.search.label}
        aria-current={props.search.current ? 'page' : undefined}
        data-slot='tab-bar-search'
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full [view-transition-class:bar] pushed:[view-transition-name:tab-search] material-bar',
          isBottom ? 'size-15.5' : 'size-12',
          props.search.current ? 'text-primary' : 'text-foreground',
          FOCUS
        )}
      >
        <Icon icon={Search01Icon} size={isBottom ? 24 : 20} strokeWidth={2} />
      </Link>
    </nav>
  )
}
