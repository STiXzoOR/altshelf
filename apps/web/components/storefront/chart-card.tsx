import type * as React from 'react'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Card } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * The Top Charts card (§19.6): a rank in the corner, a centred icon, the name, a line under it, and a View pill.
 *
 * The whole card is one link, so the pill is a `span` carrying `buttonVariants` — the link's own words, as on the
 * app row — and a reader hears one link named for the app rather than a card and a button with the same
 * destination. `apps.apple.com` says View on these because a chart card leads to a page. The App Store draws it as
 * blue on a light blue; here it is the filled key colour, because the teal on a tint over the grouped surface reaches
 * 3.5:1 and AA asks 4.5.
 *
 * `slot` and `dataset` are for the components built on this one: a `source-card` is a chart card whose link is
 * called `source-card` and carries `data-trust` and `data-health`, so a filter can read what a reviewer decided.
 */
interface ChartCardProps {
  href: string
  /** The icon tile: an `app-icon` at `tile` size, or a `source-icon` in a 64 px box. */
  icon: React.ReactNode
  name: string
  /** One line under the name: a subtitle, or how many apps a source carries. */
  line?: React.ReactNode
  /** Badges and dots under the line: trust, health, flags. */
  meta?: React.ReactNode
  /** The position in the chart. */
  rank?: number | undefined
  /** The pill's words. A label, not a control: the card is the link. */
  actionLabel: string
  /** What the link element is called in `data-slot`, for a component built on this one. */
  slot?: string
  /** `data-*` attributes for the link element. */
  dataset?: Record<string, string>
  className?: string | undefined
}

export function ChartCard(props: ChartCardProps) {
  const data = Object.fromEntries(Object.entries(props.dataset ?? {}).map(([key, value]) => [`data-${key}`, value]))

  return (
    <Link
      data-slot={props.slot ?? 'chart-card'}
      {...data}
      href={props.href}
      className={cn(
        'group/chart block h-full rounded-3xl transition-transform duration-200 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-95 motion-reduce:transition-none',
        props.className
      )}
    >
      {/* apps.apple.com's chart card at 1440: 192px square, radius 24, the rank at 15px semibold twelve pixels
          into the corner, and the icon straight under the padding. `p-4` and `gap-2` keep the whole card near
          that height with a second line of meta under the name. It is white on the white page, lifted by a 3px,
          9px-blur shadow, and nothing changes under the pointer; in dark it is the card surface and no shadow. */}
      <Card
        data-slot='chart-card-body'
        size='sm'
        className='relative h-full items-center gap-2 rounded-3xl bg-background p-4 text-center shadow-md dark:bg-card dark:shadow-none'
      >
        {props.rank === undefined ? null : (
          <span
            data-slot='chart-card-rank'
            className='absolute top-3 left-3 text-sm font-semibold text-muted-foreground tabular-nums'
          >
            {props.rank}
          </span>
        )}
        <div data-slot='chart-card-icon' className='flex justify-center'>
          {props.icon}
        </div>
        <div className='flex w-full min-w-0 flex-col items-center gap-0.5'>
          <p data-slot='chart-card-name' className='line-clamp-2 text-center text-sm font-semibold text-balance'>
            {props.name}
          </p>
          {props.line === undefined ? null : (
            <p data-slot='chart-card-line' className='line-clamp-1 text-xs text-muted-foreground'>
              {props.line}
            </p>
          )}
          {props.meta === undefined ? null : (
            <div data-slot='chart-card-meta' className='mt-1 flex flex-wrap items-center justify-center gap-1.5'>
              {props.meta}
            </div>
          )}
        </div>
        <span data-slot='chart-card-action' className={cn(buttonVariants({ variant: 'pill', size: 'sm' }), 'mt-auto')}>
          {props.actionLabel}
        </span>
      </Card>
    </Link>
  )
}
