import type { StoreId } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * The information strip under an app's header: size, age rating, category, developer.
 *
 * It is a `dl`, so a reader is told which value belongs to which term instead of hearing eight loose words. On a
 * phone it is a snap strip like every other horizontal run of content; from `lg` it spreads across the column,
 * which is what apps.apple.com does with the same information.
 *
 * Values are `tabular-nums`. Without it the digits in "184.2 MB" and "1.0.4" shift width as the strip scrolls,
 * which reads as the text wobbling.
 */
export interface RibbonItem {
  /** The term. Uppercase is a style, not the string: pass "Size", not "SIZE". */
  label: string
  value: string
  /** The smaller line under the value — "Years Old" under "4+". */
  sub?: string
  href?: string
  /** Which clients this item is true for. The store switch hides the rest. */
  stores?: readonly StoreId[]
}

interface RibbonProps {
  items: readonly RibbonItem[]
  className?: string
}

export function Ribbon(props: RibbonProps) {
  return (
    <dl
      data-slot='ribbon'
      className={cn(
        'scroll-fade-x no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto lg:justify-between lg:gap-4 lg:overflow-visible',
        props.className
      )}
    >
      {props.items.map((item) => (
        // A `dl` may hold only `dt`, `dd`, `div`, `script` and `template`. Wrapping the pair in the anchor would
        // group them nicely and fail axe's `definition-list` outright, so the link goes inside the value.
        <div
          key={item.label}
          data-slot='ribbon-item'
          data-stores={item.stores === undefined ? undefined : item.stores.join(' ')}
          className='flex min-w-20 shrink-0 snap-start flex-col items-center gap-0.5 text-center lg:min-w-0 lg:flex-1'
        >
          <dt data-slot='ribbon-label' className='text-xs font-semibold text-muted-foreground uppercase'>
            {item.label}
          </dt>
          <dd data-slot='ribbon-value' className='text-lg font-semibold text-balance tabular-nums lg:text-base'>
            {item.href === undefined ? (
              item.value
            ) : (
              <Link href={item.href} className='text-primary'>
                {item.value}
              </Link>
            )}
          </dd>
          {item.sub === undefined ? null : (
            <dd data-slot='ribbon-sub' className='text-xs text-muted-foreground'>
              {item.sub}
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}
