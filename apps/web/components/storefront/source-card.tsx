import type { SourceView } from '@altshelf/constants/catalog'
import { type Label, labelsOf } from '@altshelf/constants/labels'
import { ChartCard } from '@/components/storefront/chart-card'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { LabelBadges } from '@/components/storefront/lockup'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { TrustLabels } from '@/components/storefront/trust-badge'

/**
 * One publisher, as a card in the hub's directory: Top Charts, for sources (§19.6, §20.6).
 *
 * A `chart-card` whose link is called `source-card` and carries what a reviewer decided as data. The mark fills the
 * card's icon box as the App Store's icon does. Under the name, the count where the App Store's card carries its one
 * line; then, because a directory of publishers is nothing without it, one more line in the same role: the trust level in
 * words. What the source is labelled stands under that, in the badges it has on every other page. The health shows only
 * when something is wrong with the feed — a dot before the trust word, with its words for a reader — because the App
 * Store marks nothing that is fine.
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
  /** What each label is called. */
  labelWords: Readonly<Record<Label, string>>
  /** The position in a ranked directory. */
  rank?: number | undefined
  /** The pill's words: "View". */
  actionLabel: string
  className?: string | undefined
}

export function SourceCard(props: SourceCardProps) {
  const source = props.source
  const labels = labelsOf({
    flags: source.flags,
    feedNsfw: source.sensitive === true,
    beta: false,
    kinds: [],
    patreon: false
  })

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
          {props.trustLabels[source.trust]}
        </>
      }
      labels={<LabelBadges labels={labels} labelWords={props.labelWords} className='justify-center' />}
      rank={props.rank}
      actionLabel={props.actionLabel}
      className={props.className}
    />
  )
}
