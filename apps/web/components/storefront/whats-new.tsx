import { cn } from '@altshelf/ui/lib/utils'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'

/**
 * What's New (§19.6): the latest version's notes, with the version and its date beside them.
 *
 * `apps.apple.com` puts the notes on the left and the version and date in a column on the right, and makes the
 * section's own link the version history; below `lg` the version line sits under the title and above the notes,
 * as the iOS App Store does. The notes go through `text`, clamped at three lines with the control to expand, and a
 * version the feed gave no notes for says so in the caller's words rather than showing nothing.
 */
interface WhatsNewProps {
  /** The section's title, in the caller's words. */
  title: string
  /** The publisher's release notes. */
  notes?: string | undefined
  /** The language the publisher wrote in, when the feed said. */
  lang?: string | undefined
  /** "Version 1.7.1", already worded. */
  versionLabel: string
  /** The date, already formatted by the page that knows the locale. */
  dateLabel?: string | undefined
  /** The expand control's words. */
  moreLabel: string
  historyHref: string
  /** The history link's visible words. */
  historyLabel: string
  /** What is said when the version has no notes. */
  emptyLabel: string
  className?: string | undefined
}

export function WhatsNew(props: WhatsNewProps) {
  return (
    <section data-slot='whats-new' aria-label={props.title} className={cn(props.className)}>
      <SectionHeader title={props.title} href={props.historyHref} linkLabel={props.historyLabel} level={2} />
      <div className='flex flex-col gap-2 lg:flex-row lg:gap-8'>
        <div className='lg:order-1 lg:w-2/3'>
          {props.notes === undefined ? (
            <p data-slot='whats-new-empty' className='text-base text-muted-foreground lg:text-sm'>
              {props.emptyLabel}
            </p>
          ) : (
            <Text
              clamp={3}
              moreLabel={props.moreLabel}
              {...(props.lang === undefined ? {} : { lang: props.lang })}
              className='text-base lg:text-sm lg:leading-relaxed'
            >
              {props.notes}
            </Text>
          )}
        </div>
        <div
          data-slot='whats-new-meta'
          className='flex items-baseline justify-between gap-4 text-sm text-muted-foreground lg:order-2 lg:w-1/3 lg:flex-col lg:items-end lg:gap-1 lg:text-right'
        >
          <span data-slot='whats-new-version' className='tabular-nums'>
            {props.versionLabel}
          </span>
          {props.dateLabel === undefined ? null : <span data-slot='whats-new-date'>{props.dateLabel}</span>}
        </div>
      </div>
    </section>
  )
}
