import { useTranslations } from 'next-intl'
import type { Listing } from '@altshelf/constants/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { AppRow } from '@/components/storefront/app-row'
import { EmptyState } from '@/components/storefront/empty-state'

/**
 * Every app a source carries, as rows.
 *
 * The list semantics go on a wrapper rather than on the row: `ItemGroup` is `role="list"`, the row *is* the link,
 * and putting `role="listitem"` on it would destroy the link role. The story gate caught that once already.
 */
interface AppListProps {
  listings: readonly Listing[]
  /** What the list contains, for a reader choosing between the several a page has. */
  label: string
  /** Where a row goes. The bundle id is encoded, because feeds publish ids with characters a path must escape. */
  hrefFor: (bundleId: string) => string
}

export function AppList(props: AppListProps) {
  const t = useTranslations('source')
  const notices = useTranslations('notices')

  if (props.listings.length === 0) {
    return <EmptyState title={t('appsEmptyTitle')} body={t('appsEmptyBody')} />
  }

  return (
    <ItemGroup data-slot='app-list' aria-label={props.label} className='gap-2'>
      {props.listings.map((listing) => (
        <div key={listing.app.bundleId} role='listitem'>
          <AppRow
            listing={listing}
            label={t('get')}
            href={props.hrefFor(listing.app.bundleId)}
            revealLabel={notices('reveal')}
          />
        </div>
      ))}
    </ItemGroup>
  )
}
