import type { SourceView } from '@altshelf/constants/catalog'
import { Item, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'

/** One source as one row, the link itself: its icon, its name, who a reviewer says runs it, and how much it carries. */
interface SourceRowProps {
  source: SourceView
  href: string
  /** Worded and pluralised by the caller. */
  appCountLabel: string
  trustLabels: TrustLabels
  /** A hairline under the words, between this row and the next one. */
  rule?: boolean | undefined
  className?: string | undefined
}

export function SourceRow(props: SourceRowProps) {
  return (
    <Item
      data-slot='source-row'
      render={<IntentLink href={props.href} />}
      className={cn(
        'relative min-h-18.5 flex-nowrap gap-3 rounded-none border-0 p-0 py-3 [a]:hover:bg-transparent',
        props.rule === true &&
          'before:absolute before:start-17 before:end-0 before:bottom-0 before:h-[0.5px] before:bg-border',
        props.className
      )}
    >
      <span className='size-14 shrink-0'>
        <SourceIcon source={props.source} />
      </span>
      <ItemContent className='min-w-0 gap-0'>
        <span data-slot='source-row-name' className='truncate text-title-3 font-semibold group-hover/item:underline'>
          {props.source.name}
        </span>
        <span className='text-callout text-muted-foreground'>{props.appCountLabel}</span>
      </ItemContent>
      <TrustBadge trust={props.source.trust} labels={props.trustLabels} className='shrink-0' />
    </Item>
  )
}
