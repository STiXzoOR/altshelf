import type * as React from 'react'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Card } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * `apps.apple.com`'s Top Charts card (spec §20.6), read from the charts dump at three widths on 2026-09-06.
 *
 * `.container`: a flex column centred in 24px of padding with 10 between its parts, `rounded-2xl` on `bg-card` and
 * the small shadow, square from `lg` and 9:10 below — 201 × 201 at 1440, 252 × 280 on a tablet, 160 × 178 on a
 * phone — with the content overflowing the padding a little when it must, as Apple's does. `.ordinal` absolute at
 * 12 / 12, `title-1` semibold in the secondary label (`title-3` on a phone). The icon two fifths of the content's
 * width with 4 above — 61 at 1440, 82 on a tablet, 45 on a phone. The name 13px semibold at a 1.1 line height,
 * clamped at two lines (`title-3` at 20 on a tablet); the line `subhead` in the secondary label, 4 under. The pill
 * `subhead` bold at 7 × 16 (the 13 / 18 pill on a tablet). Nothing moves under the pointer or a press.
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
  /** The icon tile, filling the box: an `app-icon` at `chart` size, or a `source-icon` at `size-full`. */
  icon: React.ReactNode
  name: string
  /** One line under the name: a subtitle, or how many apps a source carries. */
  line?: React.ReactNode
  /** One more line under it, for a component that needs one: a source's trust and flags. */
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

/** `.container`'s ratio is on its border box: with the padding inside it, its content grows the box when it must. */
const BODY =
  'relative flex aspect-[9/10] h-full flex-col items-center justify-center gap-2.5 overflow-visible rounded-2xl bg-card p-6 text-center shadow-sm ring-0 lg:aspect-square'

/** `.multiline-clamp h3`: 13px semibold at a 1.1 line height, two lines; the tablet's 15 / 20. */
const NAME =
  'line-clamp-2 text-center text-headline leading-[1.1] font-semibold break-words sm:text-title-3 sm:leading-5 lg:text-headline lg:leading-[1.1]'

/**
 * `.get-button.gray` on a chart card: 11 / 14 bold at 7 × 16, and the tablet's 13 / 18 at the same padding. Its
 * `margin-top: auto` takes whatever the card has spare, so on the tablet it sits at the foot while the icon and the
 * words stay at the top; where the content fills the card, as at 1440, the margin is nothing and all of it centres.
 */
const ACTION = 'mt-auto sm:h-8 sm:text-headline lg:h-7 lg:text-subhead'

export function ChartCard(props: ChartCardProps) {
  const data = Object.fromEntries(Object.entries(props.dataset ?? {}).map(([key, value]) => [`data-${key}`, value]))

  return (
    <IntentLink
      data-slot={props.slot ?? 'chart-card'}
      {...data}
      href={props.href}
      className={cn(
        'group/chart block h-full rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        props.className
      )}
    >
      {/* `.container`: white at 92 % on the light page and white at a tenth on the dark one — which is what `bg-card`
          is in each scheme — on the App Store's small shadow, in both, and no ring. */}
      <Card data-slot='chart-card-body' size='sm' className={BODY}>
        {props.rank === undefined ? null : (
          <span
            data-slot='chart-card-rank'
            className='absolute top-3 left-3 text-title-3 font-semibold text-muted-foreground tabular-nums sm:text-title-1'
          >
            {props.rank}
          </span>
        )}
        <div data-slot='chart-card-icon' className='mt-1 aspect-square w-2/5'>
          {props.icon}
        </div>
        <div data-slot='chart-card-words' className='flex w-full min-w-0 flex-col gap-1'>
          <p data-slot='chart-card-name' className={NAME}>
            {props.name}
          </p>
          {props.line === undefined ? null : (
            <p data-slot='chart-card-line' className='line-clamp-1 text-subhead text-muted-foreground'>
              {props.line}
            </p>
          )}
          {props.meta === undefined ? null : (
            <p data-slot='chart-card-meta' className='line-clamp-1 text-subhead text-muted-foreground'>
              {props.meta}
            </p>
          )}
        </div>
        <span
          data-slot='chart-card-action'
          className={cn(buttonVariants({ variant: 'pill', size: 'pill-sm' }), ACTION)}
        >
          {props.actionLabel}
        </span>
      </Card>
    </IntentLink>
  )
}
