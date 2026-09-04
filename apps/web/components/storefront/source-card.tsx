import type { Flag, SourceView } from '@altshelf/constants/catalog'
import { Badge } from '@altshelf/ui/components/badge'
import { Item, ItemContent, ItemMedia } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'
import { Link } from '@/i18n/navigation'

/**
 * One publisher, as a row in the hub's directory.
 *
 * The app count arrives as words, not a number. "1 apps" is what a bare count and a hard-coded noun produce, and
 * plural rules are not the same in every language — §18 puts that decision on the page, which knows the locale.
 */
interface SourceCardProps {
  source: SourceView
  href: string
  /** How many apps this source carries, already worded and pluralised by the caller. */
  appCountLabel: string
  trustLabels: TrustLabels
  healthLabels: HealthLabels
  /** What each content label is called. */
  flagLabels: Record<Flag, string>
  className?: string | undefined
}

export function SourceCard(props: SourceCardProps) {
  const source = props.source

  return (
    <Item
      data-slot='source-card'
      data-trust={source.trust}
      data-health={source.health}
      className={cn('bg-card', props.className)}
      render={<Link href={props.href} />}
    >
      <ItemMedia variant='image' className='size-12 self-center rounded-full'>
        <SourceIcon source={source} />
      </ItemMedia>
      <ItemContent className='min-w-0 gap-1.5'>
        <p data-slot='source-card-name' className='truncate text-base font-semibold'>
          {source.name}
        </p>
        <div className='flex flex-wrap items-center gap-2'>
          <span data-slot='source-card-count' className='text-sm text-muted-foreground'>
            {props.appCountLabel}
          </span>
          <TrustBadge trust={source.trust} labels={props.trustLabels} />
          <HealthDot health={source.health} labels={props.healthLabels} />
        </div>
        {source.flags.length === 0 ? null : (
          <div data-slot='source-card-flags' className='flex flex-wrap gap-1.5'>
            {source.flags.map((flag) => (
              <Badge key={flag} variant='outline' data-flag={flag}>
                {props.flagLabels[flag]}
              </Badge>
            ))}
          </div>
        )}
      </ItemContent>
    </Item>
  )
}
