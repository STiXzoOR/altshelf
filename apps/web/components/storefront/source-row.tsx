import type { Flag, SourceView } from '@altshelf/constants/catalog'
import { Item, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'

/**
 * One source as one row: its icon, its name, its flags, how much it carries and who a reviewer says runs it, and its Add. The link
 * covers the row, and Add stands over it, as in an app's.
 */
interface SourceRowProps {
  source: SourceView
  href: string
  /** Worded and pluralised by the caller. */
  appCountLabel: string
  trustLabels: TrustLabels
  /** What each content label is called. A reviewer's warning goes wherever the source is offered. */
  flagLabels: Record<Flag, string>
  /** The word on its Add. */
  addLabel: string
  /** A hairline under the words, between this row and the next one. */
  rule?: boolean | undefined
  className?: string | undefined
}

export function SourceRow(props: SourceRowProps) {
  const source = props.source

  return (
    <div
      data-slot='source-row'
      className={cn(
        'relative flex min-h-18.5 min-w-0 items-center gap-3 py-3',
        props.rule === true &&
          'before:absolute before:start-17 before:end-0 before:bottom-0 before:h-[0.5px] before:bg-border',
        props.className
      )}
    >
      <Item
        data-slot='source-row-link'
        render={<IntentLink href={props.href} />}
        className='min-w-0 flex-1 flex-nowrap gap-3 rounded-none border-0 p-0 after:absolute after:inset-0 [a]:hover:bg-transparent'
      >
        <span className='size-14 shrink-0'>
          <SourceIcon source={source} />
        </span>
        <ItemContent className='min-w-0 gap-0'>
          <span data-slot='source-row-name' className='truncate text-title-3 font-semibold group-hover/item:underline'>
            {source.name}
          </span>
          <span className='flex flex-wrap items-center gap-x-2 gap-y-1 text-callout text-muted-foreground'>
            {[...source.flags.map((flag) => props.flagLabels[flag]), props.appCountLabel].join(' · ')}{' '}
            <TrustBadge trust={source.trust} labels={props.trustLabels} className='shrink-0' />
          </span>
        </ItemContent>
      </Item>
      <div className='relative z-1 shrink-0'>
        <GetButton target={{ kind: 'source', slug: source.slug, name: source.name }} label={props.addLabel} />
      </div>
    </div>
  )
}
