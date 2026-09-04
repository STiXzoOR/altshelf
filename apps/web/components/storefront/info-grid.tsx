import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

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
        'flex flex-col rounded-2xl bg-card px-4 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-6 lg:rounded-none lg:bg-transparent lg:px-0 xl:grid-cols-3',
        props.className
      )}
    >
      {props.entries.map((entry) => (
        <div
          key={entry.term}
          data-slot='info-grid-row'
          className='flex min-h-11 items-baseline justify-between gap-4 border-t border-border/60 py-2.5 first:border-t-0 lg:block lg:min-h-0 lg:border-t-0 lg:py-0'
        >
          <dt data-slot='info-grid-term' className='shrink-0 text-sm text-muted-foreground lg:mb-1'>
            {entry.term}
          </dt>
          <dd
            data-slot='info-grid-value'
            className={cn(
              'min-w-0 text-right text-sm wrap-anywhere lg:text-left',
              entry.numeric === true && 'tabular-nums'
            )}
          >
            {entry.href === undefined ? (
              entry.value
            ) : (
              <Link href={entry.href} className='text-primary'>
                {entry.value}
              </Link>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
