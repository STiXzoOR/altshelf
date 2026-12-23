import type { Listing } from '@altshelf/constants/catalog'
import { Badge } from '@altshelf/ui/components/badge'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Item, ItemActions, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * One app, as one source offers it.
 *
 * It sits on `Item` for one reason: the primitive's `render` prop makes the row *be* the link, so there is no
 * wrapper between the row and its click target and no second control nested inside the first. Everything else the
 * primitive brings — the focus ring, the hover ground, the flex row — comes free with that.
 *
 * The View control is a `span` carrying `buttonVariants`, not a `Button`. Inside a row that is already the link it
 * is the link's own words; a `button` inside an `a` is invalid markup and axe fails it as `nested-interactive`.
 * The `pill` variant is the App Store's pill: fully round, bold, the key colour as words on a tint of itself.
 *
 * It is `apps.apple.com`'s small lockup (§20.6): the icon at 64px in the iOS mask with the App Store's inset
 * stroke, 16px to the words, the name at title-3 semibold clamped at two lines, the subtitle at callout in the
 * secondary label, the View pill at the end; a `Beta` badge when the listing is a pre-release build — AltStore's
 * own feed lists three apps twice with the same name — and a rank at title-1 when the shelf is ranked. Below `sm`
 * it is the iOS App Store's list row, flat with an inset hairline, the name at headline and the subtitle at
 * footnote; from `sm` it is the bare lockup in a grid. Neither has a hover ground: the pill answers the pointer,
 * as theirs does.
 *
 * `ItemTitle` and `ItemDescription` are deliberately not used: both carry `text-sm`, the row reads at two sizes,
 * and overriding a registry font size on every row is how a component ends up owning a type scale.
 */
interface AppRowProps {
  listing: Listing
  /** The Get control's words. A prop, never a literal — §18. */
  label: string
  /** Where the row goes. Omit on the app's own page, where the row is the header rather than a link. */
  href?: string
  /** The app is what the page is about, so its name is the page heading. */
  heading?: boolean
  /** Name the icon for the cross-page view transition. One row per page may. */
  morph?: boolean
  /** What lifts the blur on artwork from a flagged source. An English default lives beside `AppIcon`. */
  revealLabel?: string
  /** The word for a pre-release build. Shown only when the listing is one; a prop, never a literal — §18. */
  betaLabel?: string | undefined
  /** The position on a ranked shelf, shown before the icon. */
  rank?: number | undefined
  /** The App Store's 48px lockup, for an event card's chin, in place of the row's 64. */
  compact?: boolean | undefined
  className?: string | undefined
}

export function AppRow(props: AppRowProps) {
  const app = props.listing.app
  const NameTag = props.heading === true ? 'h1' : 'p'

  return (
    <Item
      data-slot='app-row'
      data-name={[app.name, app.subtitle, app.developer].filter(Boolean).join(' ').toLowerCase()}
      data-category={app.category}
      data-kinds={props.listing.kinds.join(' ')}
      // `min-w-0`: a grid track sizes to its item's minimum, and a truncated line's minimum is the whole line —
      // without it a long subtitle widens a shelf column and runs under the next. The row is apps.apple.com's bare
      // lockup at every width: no line, no hover ground; the pill answers the pointer. The grouped grey card was
      // AltStore's row, and is gone.
      className={cn('min-w-0 gap-4 rounded-none border-0 px-0 py-0 [a]:hover:bg-transparent', props.className)}
      render={props.href === undefined ? undefined : <IntentLink href={props.href} />}
    >
      {props.rank === undefined ? null : (
        <span
          data-slot='app-row-rank'
          className='w-6 shrink-0 text-center text-title-1 font-semibold text-muted-foreground tabular-nums'
        >
          {props.rank}
        </span>
      )}
      <AppIcon
        app={app}
        morph={props.morph === true}
        {...(props.compact === true ? { size: 'card' as const } : {})}
        {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
      />
      {/* The words and the pill share one box beside the icon: apps.apple.com's lockup has no line under it at any
          width. */}
      <div data-slot='app-row-body' className='flex min-w-0 flex-1 items-center gap-4 self-stretch'>
        <ItemContent className='min-w-0 gap-0.5'>
          <div className='flex min-w-0 items-center gap-2'>
            <NameTag
              data-slot='app-row-name'
              className={cn(
                // `break-words`: a name that is one long word breaks across the clamp's lines and ends in its
                // ellipsis, where a webkit box would cut it at the column with none (320, 2026-09-07).
                'min-w-0 flex-1 text-title-3 font-semibold break-words',
                props.compact === true ? 'line-clamp-1' : 'line-clamp-2'
              )}
            >
              {app.name}
            </NameTag>
            {app.beta === true && props.betaLabel !== undefined ? (
              <Badge data-slot='app-row-badge' variant='secondary' className='shrink-0 uppercase'>
                {props.betaLabel}
              </Badge>
            ) : null}
          </div>
          {/* apps.apple.com sets the lockup's second line at 12px (callout). */}
          <p data-slot='app-row-subtitle' className='truncate text-callout text-muted-foreground'>
            {app.subtitle ?? app.developer}
          </p>
        </ItemContent>
        <ItemActions>
          {/* `.button-container`: 16px of margin after the pill, so it ends 16 in from the row's end (the Apps dump). */}
          <span data-slot='app-row-action' className={cn(buttonVariants({ variant: 'pill', size: 'pill' }), 'me-4')}>
            {props.label}
          </span>
        </ItemActions>
      </div>
    </Item>
  )
}
