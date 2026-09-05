import type { StoreId } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * The information strip under an app's header: size, version, requirement, developer, category (§19.6).
 *
 * It is a `dl`, so a reader is told which value belongs to which term instead of hearing eight loose words. On a
 * phone it is a snap strip like every other horizontal run of content, running under the gutter to the screen's
 * edge as a shelf does; from `lg` it spreads across the column, which is what apps.apple.com does with the same
 * information. The three roles are §20.9's — the label at subhead semibold in capitals, the value at title-1
 * bold, the sub at subhead, 4px apart — and `onTint` swaps the muted colour for the tint's
 * foreground when the strip sits inside a hero. Solid, never dimmed: the tint pair guarantees AA for solid white
 * only, and the quiet lines are quiet by size.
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
  /** The strip sits on a tinted ground — inside a hero — so its quiet text is the tint's foreground, not the theme's. */
  onTint?: boolean | undefined
  className?: string
}

export function Ribbon(props: RibbonProps) {
  const quiet = props.onTint === true ? 'text-tint-foreground' : 'text-muted-foreground'

  return (
    <dl
      data-slot='ribbon'
      data-on-tint={props.onTint === true ? 'true' : undefined}
      className={cn(
        'no-scrollbar -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:justify-between lg:gap-5 lg:overflow-visible lg:px-0 lg:scroll-px-0',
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
          className='flex min-w-24 shrink-0 snap-start flex-col items-center gap-1 text-center lg:min-w-0 lg:flex-1'
        >
          <dt data-slot='ribbon-label' className={cn('text-subhead font-semibold uppercase', quiet)}>
            {item.label}
          </dt>
          <dd
            data-slot='ribbon-value'
            className='text-title-1 font-bold text-ribbon-foreground text-balance tabular-nums'
          >
            {item.href === undefined ? (
              item.value
            ) : (
              <Link href={item.href} className={props.onTint === true ? 'underline underline-offset-4' : undefined}>
                {item.value}
              </Link>
            )}
          </dd>
          {item.sub === undefined ? null : (
            <dd data-slot='ribbon-sub' className={cn('text-subhead', quiet)}>
              {item.sub}
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}
