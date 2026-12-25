import type * as React from 'react'
import type { SourceView } from '@altshelf/constants/catalog'
import { type Label, labelsOf } from '@altshelf/constants/labels'
import { cn } from '@altshelf/ui/lib/utils'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { IntentLink } from '@/components/storefront/intent-link'
import { LabelBadges } from '@/components/storefront/lockup'
import { SourceIcon } from '@/components/storefront/source-icon'
import { OfficialMark, type TrustLabels } from '@/components/storefront/trust-badge'

/**
 * One source as one row: its icon, its name, who a reviewer says runs it, and how much it carries.
 *
 * The name is the link and covers the row. Its Add stands over that, beside it. In a directory it is a row on a phone
 * and a card elsewhere, where the publisher's own line has room as well.
 */
interface SourceRowProps {
  source: SourceView
  href: string
  /** Worded and pluralised by the caller. */
  appCountLabel: string
  trustLabels: TrustLabels
  /** Its Add. */
  action?: React.ReactNode
  /** What is wrong with its feed, for a row that says so. */
  healthLabels?: HealthLabels | undefined
  /** What each label is called, for a row that has them. */
  labelWords?: Readonly<Record<Label, string>> | undefined
  /** A card, from an iPad on. */
  isCard?: boolean | undefined
  /** A hairline under the words, between this row and the next one. */
  rule?: boolean | undefined
  className?: string | undefined
}

/** `flex-wrap` puts the publisher's line under the rest of the card. */
const CARD =
  'flex-wrap content-start gap-y-3 rounded-3xl bg-card p-5 shadow-sm phone:min-h-18.5 phone:flex-nowrap phone:rounded-none phone:bg-transparent phone:p-0 phone:py-3 phone:shadow-none'
const RULE = 'before:absolute before:start-17 before:end-0 before:bottom-0 before:h-[0.5px] before:bg-border'

export function SourceRow(props: SourceRowProps) {
  const source = props.source
  const isCard = props.isCard === true
  const labels = labelsOf({
    flags: source.flags,
    feedNsfw: source.sensitive === true,
    beta: false,
    kinds: [],
    patreon: false
  })

  return (
    <div
      data-slot='source-row'
      className={cn(
        'group/source relative flex min-w-0 items-center gap-3',
        isCard ? CARD : 'min-h-18.5 py-3',
        props.rule === true && [RULE, isCard && 'before:hidden phone:before:block'],
        props.className
      )}
    >
      <span className={cn('size-14 shrink-0', isCard && 'size-12 phone:size-14')}>
        <SourceIcon source={source} />
      </span>
      <div className='min-w-0 flex-1'>
        <span className='flex items-center gap-1.5'>
          <IntentLink
            href={props.href}
            opens={{ kind: 'source', source }}
            dir='auto'
            data-slot='source-row-name'
            // Two lines on a card, which on an iPad leaves a name less room than a phone's row does.
            className={cn(
              'min-w-0 text-title-3 font-semibold break-words outline-none group-hover/source:underline after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring',
              isCard ? 'line-clamp-2 phone:line-clamp-1' : 'line-clamp-1'
            )}
          >
            {source.name}
          </IntentLink>
          {source.trust === 'official' ? (
            // The line under it says the same.
            <span aria-hidden='true' className='contents'>
              <OfficialMark label={props.trustLabels.official} />
            </span>
          ) : null}
        </span>
        {/* The count takes a line of its own, whole, where the words leave it no room, as they do in Greek. */}
        <p className='text-callout text-muted-foreground tabular-nums'>
          {props.trustLabels[source.trust]} · {props.appCountLabel.replaceAll(' ', '\u00a0')}
        </p>
        {props.healthLabels === undefined || source.health === 'healthy' ? null : (
          <HealthDot health={source.health} labels={props.healthLabels} labelled className='justify-start' />
        )}
        {props.labelWords === undefined ? null : <LabelBadges labels={labels} labelWords={props.labelWords} />}
      </div>
      {props.action === undefined ? null : (
        <div data-slot='source-row-action' className='relative z-1 shrink-0 empty:hidden'>
          {props.action}
        </div>
      )}
      {!isCard || source.subtitle === undefined ? null : (
        <p dir='auto' className='line-clamp-2 basis-full text-callout text-muted-foreground phone:hidden'>
          {source.subtitle}
        </p>
      )}
    </div>
  )
}
