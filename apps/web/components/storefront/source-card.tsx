import type { Flag, SourceView } from '@altshelf/constants/catalog'
import { Badge } from '@altshelf/ui/components/badge'
import { ChartCard } from '@/components/storefront/chart-card'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'

/**
 * One publisher, as a card in the hub's directory: Top Charts, for sources (§19.6).
 *
 * A `chart-card` whose link is called `source-card` and carries what a reviewer decided as data. The mark is round,
 * where an app's icon is a squircle — the one thing a directory has to get right at a glance — and the trust badge,
 * the health dot and the flags sit under the count as the card's meta line.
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
  /** The position in a ranked directory. */
  rank?: number | undefined
  /**
   * The pill's words. An English default beside the component, per `docs/patterns/localisation.md`: it names a
   * control this component owns, and a page that knows the locale passes the reader's words.
   */
  actionLabel?: string | undefined
  className?: string | undefined
}

/** The default the pill carries when a caller has not given it words. */
const ACTION_LABEL = 'View'

export function SourceCard(props: SourceCardProps) {
  const source = props.source

  return (
    <ChartCard
      slot='source-card'
      dataset={{ trust: source.trust, health: source.health }}
      href={props.href}
      icon={
        <span className='block size-14'>
          <SourceIcon source={source} />
        </span>
      }
      name={source.name}
      line={<span data-slot='source-card-count'>{props.appCountLabel}</span>}
      meta={
        <>
          <TrustBadge trust={source.trust} labels={props.trustLabels} />
          {/* The dot alone: with its words the meta ran to two lines, and a chart card's sub line is one. */}
          <HealthDot health={source.health} labels={props.healthLabels} labelled={false} />
          {source.flags.length === 0 ? null : (
            <span data-slot='source-card-flags' className='contents'>
              {source.flags.map((flag) => (
                <Badge key={flag} variant='outline' data-flag={flag}>
                  {props.flagLabels[flag]}
                </Badge>
              ))}
            </span>
          )}
        </>
      }
      rank={props.rank}
      actionLabel={props.actionLabel ?? ACTION_LABEL}
      className={props.className}
    />
  )
}
