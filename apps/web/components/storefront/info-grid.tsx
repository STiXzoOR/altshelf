import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * The Information section (§19.6): what a feed says about a version, as a definition list.
 *
 * On a phone it is iOS's inset grouped list — the grouped surface, a hairline between rows, the value at the
 * right — and from `lg` it is `apps.apple.com`'s grid, two columns and then three, each term over its value. One
 * `dl` and one DOM order do both; the classes switch at the breakpoint and nothing decides in JavaScript.
 *
 * A value that is a number is `tabular-nums`, so a column of sizes lines up. A value with a destination is a link.
 */
export interface InfoEntry {
  term: string
  value: string
  href?: string
  /** The value is digits a reader compares — a size, a version — so its digits hold still. */
  numeric?: boolean
}

interface InfoGridProps {
  entries: readonly InfoEntry[]
  className?: string | undefined
}

export function InfoGrid(props: InfoGridProps) {
  return (
    <dl
      data-slot='info-grid'
      className={cn(
        // The iOS App Store's Information is a flat list with hairlines, not an inset group; from `lg` it is
        // apps.apple.com's grid.
        'flex flex-col lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-6 xl:grid-cols-3',
        props.className
      )}
    >
      {props.entries.map((entry) => (
        <div
          key={entry.term}
          data-slot='info-grid-row'
          className='flex min-h-11 items-baseline justify-between gap-4 border-t border-border/60 py-2.5 first:border-t-0 lg:block lg:min-h-0 lg:border-t-0 lg:py-0'
        >
          <dt data-slot='info-grid-term' className='shrink-0 text-body text-muted-foreground lg:mb-1'>
            {entry.term}
          </dt>
          <dd
            data-slot='info-grid-value'
            className={cn(
              'min-w-0 text-right text-body wrap-anywhere lg:text-left',
              entry.numeric === true && 'tabular-nums'
            )}
          >
            {entry.href === undefined ? (
              entry.value
            ) : (
              // The foreground with a chevron rather than the key colour: on the inset list's ground the key
              // colour measures 4.33:1, and a chevron says "this leads somewhere" on any ground.
              <IntentLink
                href={entry.href}
                className='inline-flex items-center gap-1 text-foreground underline-offset-2 hover:underline'
              >
                {entry.value}
                <span data-slot='info-grid-chevron' aria-hidden='true' className='text-muted-foreground'>
                  <Icon icon={ArrowRight01Icon} size={14} strokeWidth={2.5} />
                </span>
              </IntentLink>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
