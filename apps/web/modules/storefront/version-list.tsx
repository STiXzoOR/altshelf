import { useFormatter, useTranslations } from 'next-intl'
import { Badge } from '@altshelf/ui/components/badge'
import { EmptyState } from '@/components/storefront/empty-state'
import { Text } from '@/components/storefront/text'
import type { VersionView } from '@/data/types'
import { formatSize } from '@/i18n/size'

/** What the list shows of a version. */
export type VersionEntry = Pick<VersionView, 'version' | 'build' | 'date' | 'notes' | 'size'>

/**
 * Everything a source has offered for one app, newest first: on the page of its own, and in a desktop's dialog.
 *
 * Each release is the version and the date on one line, then its notes, folded after five lines, and the size as a
 * footnote. The build number is never on screen — constraint 11 — but it keeps two entries with one version apart.
 *
 * The notes are the publisher's own words and carry no `lang`, because the feed format has no locale for them.
 */
interface VersionListProps {
  versions: readonly VersionEntry[]
  /** Under the page's title, or under a dialog's, which is itself a second. */
  level?: 2 | 3 | undefined
}

export function VersionList(props: VersionListProps) {
  const t = useTranslations('source')
  const app = useTranslations('app')
  const format = useFormatter()
  const Heading = `h${props.level ?? 2}` as const

  if (props.versions.length === 0) {
    return <EmptyState title={t('versionsEmptyTitle')} body={t('versionsEmptyBody')} />
  }

  return (
    <ol data-slot='version-list' className='max-w-4xl'>
      {props.versions.map((version, index) => (
        <li
          key={`${version.version}-${version.build ?? ''}`}
          className='flex flex-col gap-1.5 border-b-[0.5px] border-border py-4 first:pt-0 last:border-0'
        >
          <div className='flex items-center gap-2'>
            <Heading className='min-w-0 text-title-3 font-semibold wrap-anywhere tabular-nums'>
              {version.version}
            </Heading>
            {index === 0 ? <Badge variant='trust'>{t('newest')}</Badge> : null}
            {version.date === undefined ? null : (
              <p data-slot='version-date' className='ms-auto shrink-0 text-callout text-muted-foreground tabular-nums'>
                {format.dateTime(new Date(version.date), 'short')}
              </p>
            )}
          </div>
          <div data-slot='version-notes' className='text-body'>
            {version.notes === undefined ? (
              <p className='text-muted-foreground'>{app('whatsNewEmpty')}</p>
            ) : (
              <Text clamp={5} moreLabel={t('more')} moreOf={version.version}>
                {version.notes}
              </Text>
            )}
          </div>
          {version.size === undefined ? null : (
            <p className='text-callout text-muted-foreground tabular-nums'>{formatSize(format, version.size)}</p>
          )}
        </li>
      ))}
    </ol>
  )
}
