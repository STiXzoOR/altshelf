import type * as React from 'react'
import type { Flag, SourceView } from '@altshelf/constants/catalog'
import { Item, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'

/**
 * One source as one row, the link itself: its icon, its name, who a reviewer says runs it, and how much it carries.
 *
 * With an `action` the row is a box around the link, as an app's is, and the link covers it. The badge gives the action
 * its place and its word goes into the second line.
 */
interface SourceRowProps {
  source: SourceView
  href: string
  /** Worded and pluralised by the caller. */
  appCountLabel: string
  trustLabels: TrustLabels
  /** What each content label is called. A reviewer's warning goes wherever the source is offered. */
  flagLabels: Record<Flag, string>
  /** Its Add, beside the link. */
  action?: React.ReactNode
  /** A hairline under the words, between this row and the next one. */
  rule?: boolean | undefined
  className?: string | undefined
}

const ROW = 'relative min-h-18.5 gap-3 py-3'
const RULE = 'before:absolute before:start-17 before:end-0 before:bottom-0 before:h-[0.5px] before:bg-border'

export function SourceRow(props: SourceRowProps) {
  const hasAction = props.action !== undefined
  const row = cn(ROW, props.rule === true && RULE, props.className)

  const line = [
    ...(hasAction ? [props.trustLabels[props.source.trust]] : []),
    ...props.source.flags.map((flag) => props.flagLabels[flag]),
    props.appCountLabel
  ].join(' · ')

  const link = (
    <Item
      data-slot='source-row'
      render={<IntentLink href={props.href} />}
      className={cn(
        'flex-nowrap gap-3 rounded-none border-0 p-0 [a]:hover:bg-transparent',
        hasAction ? 'min-w-0 flex-1 after:absolute after:inset-0' : row
      )}
    >
      <span className='size-14 shrink-0'>
        <SourceIcon source={props.source} />
      </span>
      <ItemContent className='min-w-0 gap-0'>
        <span data-slot='source-row-name' className='truncate text-title-3 font-semibold group-hover/item:underline'>
          {props.source.name}
        </span>
        <span data-slot='source-row-line' className='truncate text-callout text-muted-foreground'>
          {line}
        </span>
      </ItemContent>
      {hasAction ? null : <TrustBadge trust={props.source.trust} labels={props.trustLabels} className='shrink-0' />}
    </Item>
  )

  if (!hasAction) {
    return link
  }

  return (
    <div className={cn('flex min-w-0 items-center', row)}>
      {link}
      <div data-slot='source-row-action' className='relative z-1 shrink-0'>
        {props.action}
      </div>
    </div>
  )
}
