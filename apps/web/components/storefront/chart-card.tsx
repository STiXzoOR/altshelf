import type * as React from 'react'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Card } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * `apps.apple.com`'s Top Charts card (spec §20.6): 200px square at 1440, rounded at 24 on the small shadow, 24px of
 * padding, the rank at title-1 semibold in the secondary label at the corner, the icon 64px centred, the name at
 * headline semibold on two lines, the line at callout, and the small pill at the foot. Nothing moves under the
 * pointer or a press.
 *
 * The whole card is one link, so the pill is a `span` carrying `buttonVariants` — the link's own words, as on the
 * app row — and a reader hears one link named for the app rather than a card and a button with the same
 * destination. `apps.apple.com` says View on these because a chart card leads to a page.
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
        'group/chart block h-full rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        props.className
      )}
    >
      {/* `.container`: white at 92 % on the light page and white at a tenth on the dark one — which is what `bg-card`
          is in each scheme — on the App Store's small shadow, in both. */}
      <Card
        data-slot='chart-card-body'
        size='sm'
        className='relative h-full items-center gap-2 rounded-2xl bg-card p-6 text-center shadow-sm'
      >
        {props.rank === undefined ? null : (
          <span
            data-slot='chart-card-rank'
            className='absolute top-4 left-4 text-title-1 font-semibold text-muted-foreground tabular-nums'
          >
            {props.rank}
          </span>
        )}
        <div data-slot='chart-card-icon' className='flex justify-center'>
          {props.icon}
        </div>
        <div className='flex w-full min-w-0 flex-col items-center gap-0.5'>
          <p data-slot='chart-card-name' className='line-clamp-2 text-center text-headline font-semibold text-balance'>
            {props.name}
          </p>
          {props.line === undefined ? null : (
            <p data-slot='chart-card-line' className='line-clamp-1 text-callout text-muted-foreground'>
              {props.line}
            </p>
          )}
          {props.meta === undefined ? null : (
            <div data-slot='chart-card-meta' className='mt-1 flex flex-wrap items-center justify-center gap-1.5'>
              {props.meta}
            </div>
          )}
        </div>
        <span
          data-slot='chart-card-action'
          className={cn(buttonVariants({ variant: 'pill', size: 'pill-sm' }), 'mt-auto')}
        >
          {props.actionLabel}
        </span>
      </Card>
    </Link>
  )
}
