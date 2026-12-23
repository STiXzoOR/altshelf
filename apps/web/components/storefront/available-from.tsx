import type * as React from 'react'
import type { CarrierView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { Badge } from '@altshelf/ui/components/badge'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { IntentLink } from '@/components/storefront/intent-link'
import { LabelBadges } from '@/components/storefront/lockup'
import { SourceIcon } from '@/components/storefront/source-icon'

/**
 * Every source that carries this app, on the canonical app page.
 *
 * Each row has its own install destination. The same app from two sources is two different downloads — different
 * versions, different signers — so one button for the app would have to choose, and choosing silently is how a
 * person ends up with a build they did not pick.
 *
 * It is dressed as the lockup is, and carries the labels of its own copy, but it is not one: a lockup shows an app, and
 * this row shows a source. The row is not the link: the name goes to that carrier's page for the app, and the control at the end is that
 * carrier's own install sheet — the page builds it through `installFor`, because a component cannot render the
 * feature module that owns the deep links (ADR 0037). Without `installFor` the control is a link to the same page,
 * which is what a story shows. The row also carries a health dot with its own tooltip, and a link wrapping a
 * button is invalid markup, which is the other reason the row itself is not a link.
 */
interface AvailableFromProps {
  carriers: readonly CarrierView[]
  heading: string
  /** The install control's words. */
  installLabel: string
  /** What the canonical source is called — "Recommended", in the caller's words. */
  canonicalLabel: string
  healthLabels: HealthLabels
  /** What each label is called. */
  labelWords: Readonly<Record<Label, string>>
  /** The install control for one carrier — the page's install sheet, given that carrier's feed. */
  installFor?: ((carrier: CarrierView) => React.ReactNode) | undefined
  className?: string | undefined
}

const HEADING_ID = 'available-from-heading'

export function AvailableFrom(props: AvailableFromProps) {
  return (
    // Named, so it is a landmark a reader can jump to rather than an anonymous run of rows. An unnamed
    // `<section>` has no role at all, which is the same as not being there.
    <section data-slot='available-from' aria-labelledby={HEADING_ID} className={props.className}>
      <h2 id={HEADING_ID} className='mb-3 text-xl font-bold'>
        {props.heading}
      </h2>
      {/* Flat rows with a hairline each, as the iOS App Store lists them; the grouped card was AltStore's. */}
      <ItemGroup className='gap-0'>
        {props.carriers.map((carrier) => (
          // `ItemGroup` is `role="list"`, and a list's children must be list items — the registry sets the
          // group's role and leaves this to the caller, so axe fails `aria-required-children` without it.
          <Item
            key={carrier.source.slug}
            role='listitem'
            data-slot='available-from-row'
            className='flex-nowrap gap-3 rounded-none border-0 border-b-[0.5px] border-border px-0 py-3 desktop:gap-3.5'
          >
            <ItemMedia variant='image' className='size-12 self-center rounded-full'>
              <SourceIcon source={carrier.source} />
            </ItemMedia>
            <ItemContent className='min-w-0 gap-0'>
              <p className='flex items-center gap-2'>
                <IntentLink
                  href={carrier.installHref}
                  data-slot='available-from-name'
                  className='truncate text-title-3 font-semibold'
                >
                  {carrier.source.name}
                </IntentLink>
                {carrier.canonical ? <Badge variant='trust'>{props.canonicalLabel}</Badge> : null}
              </p>
              <span className='flex items-center gap-3'>
                {carrier.version === undefined ? null : (
                  <span className='text-callout text-muted-foreground tabular-nums'>{carrier.version}</span>
                )}
                <HealthDot health={carrier.source.health} labels={props.healthLabels} />
              </span>
              <LabelBadges labels={carrier.labels} labelWords={props.labelWords} />
            </ItemContent>
            <ItemActions>
              {props.installFor === undefined ? (
                <IntentLink
                  href={carrier.installHref}
                  aria-label={`${props.installLabel} — ${carrier.source.name}`}
                  className={cn(buttonVariants({ variant: 'pill', size: 'pill' }))}
                >
                  {props.installLabel}
                </IntentLink>
              ) : (
                props.installFor(carrier)
              )}
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </section>
  )
}
