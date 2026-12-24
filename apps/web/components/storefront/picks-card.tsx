import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { cn } from '@altshelf/ui/lib/utils'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { Lockup } from '@/components/storefront/lockup'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The apps a source put first, as a card of rows (redesign §7.6).
 *
 * It stands beside an editorial card and is as tall as that one or as its own rows, whichever is more. With the row to
 * itself it is wide enough for two columns of them. A row's Get takes this source's copy, which is the one it shows.
 */
interface PicksCardProps {
  /** The source's name, over the title. */
  eyebrow: string
  title: string
  /** The source's page. */
  href: string
  listings: readonly Listing[]
  /** The source whose copies these are. */
  sourceSlug: string
  /** The word on every row's Get. */
  getLabel: string
  /** Where a row goes. The bundle id is encoded, because feeds publish ids with characters a path must escape. */
  hrefFor: (bundleId: string) => string
  /** What each label is called, for every row. */
  labelWords: Readonly<Record<Label, string>>
  revealLabel?: string | undefined
  className?: string | undefined
}

export function PicksCard(props: PicksCardProps) {
  return (
    <article
      data-slot='picks-card'
      className={cn(
        '@container min-w-0 rounded-4xl bg-card px-6 pt-6 pb-2 text-card-foreground shadow-[0_4px_14px_oklch(0_0_0/0.07)] ring-1 ring-foreground/5 phone:rounded-3xl phone:px-5 phone:pt-5 dark:shadow-[0_4px_14px_oklch(0_0_0/0.4)] dark:ring-foreground/9',
        props.className
      )}
    >
      <p
        data-slot='picks-card-eyebrow'
        className='truncate text-callout font-semibold tracking-[0.02em] text-muted-foreground uppercase'
      >
        {props.eyebrow}
      </p>
      {/* 28 on 32 on every device, as an editorial card's headline beside it is. */}
      <h2
        data-slot='picks-card-title'
        className='mt-1 mb-1.5 line-clamp-2 text-header font-bold break-words desktop:text-large-title desktop:leading-8'
      >
        <IntentLink
          href={props.href}
          className='rounded-xs outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30'
        >
          {props.title}
        </IntentLink>
      </h2>
      <ul data-slot='picks-card-list' aria-label={props.title} className='grid @3xl:grid-cols-2 @3xl:gap-x-7'>
        {props.listings.map((listing) => (
          // No hairline under the last row, or under either of the last two where they stand side by side.
          <li key={listing.app.bundleId} className='min-w-0 last:*:before:hidden @3xl:nth-last-2:odd:*:before:hidden'>
            <Lockup
              listing={listing}
              size={56}
              rule
              href={props.hrefFor(listing.app.bundleId)}
              action={<GetButton target={appTarget(listing, props.sourceSlug)} label={props.getLabel} />}
              labelWords={props.labelWords}
              revealLabel={props.revealLabel}
            />
          </li>
        ))}
      </ul>
    </article>
  )
}
