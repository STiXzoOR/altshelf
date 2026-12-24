import type * as React from 'react'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * The facts under a header, a hairline between each two: one swipe wide on a phone, to the screen's edge as a shelf is,
 * and one row on an iPad and a desktop, whose columns are equal once each has the room its words need.
 *
 * It is a `dl`, so a reader is told which value belongs to which term instead of hearing eight loose words. The strip
 * around it is what scrolls, and so what the focus reaches.
 *
 * Values are `tabular-nums`. Without it the digits in "184.2 MB" and "1.0.4" shift width as the strip scrolls,
 * which reads as the text wobbling.
 */
export interface RibbonItem {
  /** The term. Uppercase is a style, not the string: pass "Size", not "SIZE". */
  label: string
  /** The figure. A glyph stands for one only where `sub` says it in words. */
  value: React.ReactNode
  /** The smaller line under the value — "or later" under "iOS 17.4". */
  sub?: string | undefined
  href?: string
}

interface RibbonProps {
  items: readonly RibbonItem[]
  /** What the strip is called, for a reader. */
  label?: string | undefined
  className?: string
}

export function Ribbon(props: RibbonProps) {
  return (
    <div
      data-slot='ribbon'
      {...(props.label === undefined ? {} : { role: 'group', 'aria-label': props.label, tabIndex: 0 })}
      className={cn(
        'bleed no-scrollbar overflow-x-auto border-b-[0.5px] border-border py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 tablet:mx-0 tablet:px-0 desktop:mx-0 desktop:border-0 desktop:px-0 desktop:py-1',
        props.className
      )}
    >
      <dl className='flex tablet:grid tablet:auto-cols-[minmax(max-content,1fr)] tablet:grid-flow-col desktop:grid desktop:auto-cols-[minmax(max-content,1fr)] desktop:grid-flow-col'>
        {props.items.map((item) => (
          // A `dl` may hold only `dt`, `dd`, `div`, `script` and `template`. Wrapping the pair in the anchor would
          // group them nicely and fail axe's `definition-list` outright, so the link goes inside the value.
          <div
            key={item.label}
            data-slot='ribbon-item'
            className='flex max-w-52 min-w-24 shrink-0 flex-col items-center gap-0.5 border-s-[0.5px] border-border px-3 text-center first:border-s-0 phone:first:ps-0 tablet:max-w-none tablet:min-w-0 desktop:max-w-none desktop:min-w-0'
          >
            <dt data-slot='ribbon-label' className='text-subhead font-semibold text-muted-foreground uppercase'>
              {item.label}
            </dt>
            <dd
              data-slot='ribbon-value'
              className='max-w-44 min-[1200px]:max-w-60 truncate text-lg/6 font-bold text-ribbon-foreground tabular-nums phone:max-w-46 desktop:text-xl/7'
            >
              {item.href === undefined ? item.value : <IntentLink href={item.href}>{item.value}</IntentLink>}
            </dd>
            {item.sub === undefined ? null : (
              <dd
                data-slot='ribbon-sub'
                className='max-w-44 min-[1200px]:max-w-60 truncate text-xs text-muted-foreground phone:max-w-46'
              >
                {item.sub}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  )
}
