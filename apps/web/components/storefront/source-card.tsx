import type { Flag, SourceView } from '@altshelf/constants/catalog'
import { ChartCard } from '@/components/storefront/chart-card'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { TrustLabels } from '@/components/storefront/trust-badge'

/**
 * One publisher, as a card in the hub's directory: Top Charts, for sources (§19.6, §20.6).
 *
 * A `chart-card` whose link is called `source-card` and carries what a reviewer decided as data. The mark is round,
 * where an app's icon is a squircle — the one thing a directory has to get right at a glance — and fills the card's
 * icon box as the App Store's icon does. Under the name, the count where the App Store's card carries its one line;
 * then, because a directory of publishers is nothing without it, one more line in the same role: the trust level in
 * words, and the flags after it. The health shows only when something is wrong with the feed — a dot before the
 * trust word, with its words for a reader — because the App Store marks nothing that is fine.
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

/** Between the trust word and each flag, as the App Store separates the parts of a line. */
const SEPARATOR = ' · '

export function SourceCard(props: SourceCardProps) {
  const source = props.source
  const words = [props.trustLabels[source.trust], ...source.flags.map((flag) => props.flagLabels[flag])].join(SEPARATOR)

  return (
    <ChartCard
      slot='source-card'
      dataset={{ trust: source.trust, health: source.health }}
      href={props.href}
      icon={<SourceIcon source={source} className='size-full' />}
      name={source.name}
      line={<span data-slot='source-card-count'>{props.appCountLabel}</span>}
      meta={
        <>
          {source.health === 'healthy' ? null : (
            <HealthDot health={source.health} labels={props.healthLabels} labelled={false} className='me-1.5' />
          )}
          {words}
        </>
      }
      rank={props.rank}
      actionLabel={props.actionLabel ?? ACTION_LABEL}
      className={props.className}
    />
  )
}
