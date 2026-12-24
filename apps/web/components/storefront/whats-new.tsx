import type * as React from 'react'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'

/**
 * What's New: the latest version and its date, then its notes, folded after five lines, with the way to every other
 * version at the end of the title. A version the feed gave no notes for says so in the caller's words rather than
 * showing nothing.
 */
interface WhatsNewProps {
  /** The section's title, in the caller's words. */
  title: string
  /** The publisher's release notes. */
  notes?: string | undefined
  /** "Version 1.7.1", already worded. */
  versionLabel: string
  /** The date, already formatted by the page that knows the locale. */
  dateLabel?: string | undefined
  /** The expand control's words. */
  moreLabel: string
  /** The way to the version history. None for an app with one version. */
  history?: React.ReactNode
  /** What is said when the version has no notes. */
  emptyLabel: string
}

export function WhatsNew(props: WhatsNewProps) {
  return (
    <section data-slot='whats-new' aria-label={props.title} className='min-w-0'>
      <SectionHeader title={props.title} link={props.history} level={2} className='mb-1.5' />
      <p data-slot='whats-new-meta' className='mb-1.5 text-callout wrap-anywhere text-muted-foreground tabular-nums'>
        {props.dateLabel === undefined ? props.versionLabel : `${props.versionLabel} · ${props.dateLabel}`}
      </p>
      {props.notes === undefined ? (
        <p data-slot='whats-new-empty' className='text-body text-muted-foreground'>
          {props.emptyLabel}
        </p>
      ) : (
        <Text clamp={5} moreLabel={props.moreLabel} moreOf={props.title}>
          {props.notes}
        </Text>
      )}
    </section>
  )
}
