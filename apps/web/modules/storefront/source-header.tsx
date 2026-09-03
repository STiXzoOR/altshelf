import { HealthDot } from '@/components/storefront/health-dot'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge } from '@/components/storefront/trust-badge'
import type { SourceDetail } from '@/data/types'
import { formatAppCount } from '@/modules/shell/locale'
import { HEALTH_LABELS, TRUST_LABELS } from '@/modules/storefront/copy'

/**
 * The large title of a source's storefront.
 *
 * Trust and health lead because they are the two things a visitor cannot learn from the feed itself: the feed says
 * what the publisher wants it to say, and these say what a reviewer decided and what the last index run found.
 *
 * It is the chrome's `hero`, so the nav bar takes the name over as this scrolls away.
 */
interface SourceHeaderProps {
  source: SourceDetail
}

export function SourceHeader(props: SourceHeaderProps) {
  return (
    <header data-slot='source-header' className='px-4 pt-4 pb-2 lg:px-10 lg:pt-10'>
      <div className='mx-auto flex max-w-7xl items-start gap-4'>
        <SourceIcon source={props.source} className='size-16 shrink-0 lg:size-20' />
        <div className='min-w-0 flex-1'>
          <h1 className='truncate text-3xl font-bold tracking-tight lg:text-4xl'>{props.source.name}</h1>
          {props.source.subtitle === undefined ? null : (
            <p className='mt-1 truncate text-muted-foreground'>{props.source.subtitle}</p>
          )}
          <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-2'>
            <TrustBadge trust={props.source.trust} labels={TRUST_LABELS} />
            <HealthDot health={props.source.health} labels={HEALTH_LABELS} />
            <span className='text-sm text-muted-foreground'>{formatAppCount(props.source.appCount)}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
