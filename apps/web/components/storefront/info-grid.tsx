import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * Information: what a feed says about an app or a source, as a definition list.
 *
 * On a phone and an iPad it is iOS's grouped card, a row for each with its value at the end. On a desktop it is three
 * columns on the page's own ground, each term over its value. One `dl` in one order is both.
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
        'overflow-hidden rounded-3xl bg-card shadow-sm desktop:grid desktop:grid-cols-3 desktop:gap-x-7 desktop:overflow-visible desktop:rounded-none desktop:bg-transparent desktop:shadow-none',
        props.className
      )}
    >
      {props.entries.map((entry) => (
        <div
          key={entry.term}
          data-slot='info-grid-row'
          className='flex min-h-12 items-center justify-between gap-4 border-b-[0.5px] border-border px-4 py-2.5 last:border-b-0 desktop:flex-col desktop:items-start desktop:justify-start desktop:gap-0.5 desktop:px-0 desktop:py-3 desktop:last:border-b-[0.5px]'
        >
          <dt data-slot='info-grid-term' className='shrink-0 text-body text-muted-foreground desktop:text-callout'>
            {entry.term}
          </dt>
          <dd
            data-slot='info-grid-value'
            className={cn(
              'min-w-0 text-end text-body wrap-anywhere desktop:text-start',
              entry.numeric === true && 'tabular-nums'
            )}
          >
            {entry.href === undefined ? (
              entry.value
            ) : (
              // The foreground with a chevron rather than the key colour: on the card's ground the key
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
