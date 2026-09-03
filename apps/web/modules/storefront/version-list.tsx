import { Item, ItemContent, ItemDescription, ItemGroup } from '@altshelf/ui/components/item'
import { EmptyState } from '@/components/storefront/empty-state'
import type { VersionView } from '@/data/types'
import { formatDate, formatSize } from '@/modules/shell/locale'
import { EMPTY } from '@/modules/storefront/copy'

/**
 * Everything a source has offered for one app, newest first.
 *
 * The notes are the publisher's own words and carry no `lang`, because the feed format has no locale for them —
 * `docs/patterns/localisation.md` says to prefer the `localized*` bag where it matches and the parser has already
 * resolved that upstream.
 */
interface VersionListProps {
  versions: readonly VersionView[]
}

export function VersionList(props: VersionListProps) {
  if (props.versions.length === 0) {
    return <EmptyState title={EMPTY.versionsTitle} body={EMPTY.versionsBody} />
  }

  return (
    <ItemGroup data-slot='version-list' className='gap-3'>
      {props.versions.map((version) => (
        <div key={`${version.version}-${version.build ?? ''}`} role='listitem'>
          <Item variant='outline' className='items-start'>
            <ItemContent>
              <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                <h2 className='text-base font-semibold'>{version.version}</h2>
                {version.date === undefined ? null : (
                  <p className='text-sm text-muted-foreground'>{formatDate(version.date)}</p>
                )}
              </div>
              {version.notes === undefined ? null : <ItemDescription>{version.notes}</ItemDescription>}
              {version.size === undefined ? null : (
                <p className='text-sm text-muted-foreground'>{formatSize(version.size)}</p>
              )}
            </ItemContent>
          </Item>
        </div>
      ))}
    </ItemGroup>
  )
}
