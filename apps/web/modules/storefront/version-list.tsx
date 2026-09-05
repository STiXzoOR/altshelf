import { useFormatter, useTranslations } from 'next-intl'
import { Item, ItemContent, ItemGroup } from '@altshelf/ui/components/item'
import { EmptyState } from '@/components/storefront/empty-state'
import { Text } from '@/components/storefront/text'
import type { VersionView } from '@/data/types'
import { formatSize } from '@/i18n/size'

/**
 * Everything a source has offered for one app, newest first (§19.7).
 *
 * Each release is the version and the date on one line, as apps.apple.com's Version History lays them, with the
 * notes beneath clamped to three lines behind a "more" control, and the size as a footnote. The build number is
 * never on screen — constraint 11 — but it keeps two entries with one version apart.
 *
 * The notes are the publisher's own words and carry no `lang`, because the feed format has no locale for them —
 * `docs/patterns/localisation.md` says to prefer the `localized*` bag where it matches and the parser has already
 * resolved that upstream.
 */
interface VersionListProps {
  versions: readonly VersionView[]
}

export function VersionList(props: VersionListProps) {
  const t = useTranslations('source')
  const format = useFormatter()

  if (props.versions.length === 0) {
    return <EmptyState title={t('versionsEmptyTitle')} body={t('versionsEmptyBody')} />
  }

  return (
    <ItemGroup data-slot='version-list' className='gap-3 lg:max-w-4xl lg:gap-0 lg:divide-y lg:divide-border/60'>
      {props.versions.map((version) => (
        <div key={`${version.version}-${version.build ?? ''}`} role='listitem'>
          <Item
            variant='outline'
            className='items-start bg-card lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-5'
          >
            <ItemContent className='gap-2'>
              <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                <h2 className='text-title-3 font-semibold tabular-nums'>{version.version}</h2>
                {version.date === undefined ? null : (
                  <p data-slot='version-date' className='text-callout text-muted-foreground tabular-nums'>
                    {format.dateTime(new Date(version.date), 'short')}
                  </p>
                )}
              </div>
              {version.notes === undefined ? null : (
                <div data-slot='version-notes' className='text-body text-muted-foreground'>
                  <Text clamp={3} moreLabel={t('more')}>
                    {version.notes}
                  </Text>
                </div>
              )}
              {version.size === undefined ? null : (
                <p className='text-callout text-muted-foreground tabular-nums'>{formatSize(format, version.size)}</p>
              )}
            </ItemContent>
          </Item>
        </div>
      ))}
    </ItemGroup>
  )
}
