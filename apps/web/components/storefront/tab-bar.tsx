import type * as React from 'react'
import type { IconSvgElement } from '@hugeicons/react'
import { cn } from '@altshelf/ui/lib/utils'
import { TabBarTabs } from '@/components/storefront/tab-bar-tabs'

/**
 * iOS 26's floating tab bar (redesign §7.1): a glass capsule holding the site's destinations, with Search as a round
 * glass button of its own beside it. At the foot of an iPhone each tab is a glyph over its word; across the top of an
 * iPad it is the word alone, and the button for the sidebar stands at the start.
 *
 * The current tab is a plain fill inside the capsule, never a second pane of glass. Its word stays in the label colour
 * and says it is current in its weight, because the key colour is short of AA as a word on glass; the glyph carries the
 * key colour.
 *
 * It places itself and nothing more: what its destinations do when they are pressed is in `tab-bar-tabs.tsx`. Which device
 * it is on is the caller's to say, through `className`.
 */
export interface TabLink {
  href: string
  label: string
  current: boolean
}

export interface TabItem extends TabLink {
  icon: IconSvgElement
}

export interface TabBarProps {
  placement: 'bottom' | 'top'
  tabs: readonly TabItem[]
  search: TabLink
  /** The address of the page that says so, which tells one page of a tab from the next. */
  at?: string | undefined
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

export function TabBar(props: TabBarProps) {
  return (
    <nav
      data-slot='tab-bar'
      data-placement={props.placement}
      aria-label={props.label}
      className={cn('fixed z-40 flex items-center print:hidden!', PLACEMENT[props.placement], props.className)}
    >
      {props.sidebarToggle === undefined ? null : (
        <div data-slot='tab-bar-toggle' className='absolute start-6'>
          {props.sidebarToggle}
        </div>
      )}

      <TabBarTabs placement={props.placement} tabs={props.tabs} search={props.search} at={props.at} />
    </nav>
  )
}
