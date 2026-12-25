import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { ItemGroup } from '@altshelf/ui/components/item'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The apps of a page that is a list: one column of lockups on a phone, two from `sm` and three from `lg`,
 * by the width alone, so an iPad on its side has three.
 *
 * The list semantics go on a wrapper rather than on the row: `ItemGroup` is `role="list"`, the row *is* the link, and
 * `role="listitem"` on it would take the link role away.
 */
interface LockupListProps {
  listings: readonly Listing[]
  /** What the list contains, for a reader choosing between the several a page has. */
  label: string
  /** The Get control's words, for every row. */
  getLabel: string
  /** The source whose copies these are, on its own page. Without it Get takes the recommended copy. */
  sourceSlug?: string | undefined
  /** Where a row goes. The bundle id is encoded, because feeds publish ids with characters a path must escape. */
  hrefFor: (bundleId: string) => string
  /** What each label is called, for every row. */
  labelWords: Readonly<Record<Label, string>>
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel?: string | undefined
}

export function LockupList(props: LockupListProps) {
  return (
    <ItemGroup
      data-slot='lockup-list'
      aria-label={props.label}
      className='grid sm:grid-cols-2 sm:gap-x-7 lg:grid-cols-3'
    >
      {props.listings.map((listing) => (
        <div key={listing.app.bundleId} role='listitem' className='min-w-0'>
          <Lockup
            listing={listing}
            size={56}
            rule
            action={<GetButton target={appTarget(listing, props.sourceSlug)} label={props.getLabel} />}
            labelWords={props.labelWords}
            href={props.hrefFor(listing.app.bundleId)}
            sourceSlug={props.sourceSlug}
            revealLabel={props.revealLabel}
          />
        </div>
      ))}
    </ItemGroup>
  )
}
