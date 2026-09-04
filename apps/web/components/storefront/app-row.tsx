import type { Listing } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Item, ItemActions, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { Link } from '@/i18n/navigation'

/**
 * One app, as one source offers it.
 *
 * It sits on `Item` for one reason: the primitive's `render` prop makes the row *be* the link, so there is no
 * wrapper between the row and its click target and no second control nested inside the first. Everything else the
 * primitive brings — the focus ring, the hover ground, the flex row — comes free with that.
 *
 * The Get control is a `span` carrying `buttonVariants`, not a `Button`. Inside a row that is already the link it
 * is the link's own words; a `button` inside an `a` is invalid markup and axe fails it as `nested-interactive`.
 * There is no `pill` variant, because Luma's button base is `rounded-4xl` — 26px on a 32px control — so the
 * registry's default already *is* the Get pill.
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
      data-stores={storesFor(props.listing.kinds).join(' ')}
      className={cn('bg-card lg:gap-4 lg:rounded-none lg:bg-transparent lg:p-0', props.className)}
      render={props.href === undefined ? undefined : <Link href={props.href} />}
    >
      <AppIcon
        app={app}
        morph={props.morph === true}
        {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
      />
      <ItemContent className='min-w-0'>
        <NameTag data-slot='app-row-name' className='truncate text-base font-bold lg:text-lg'>
          {app.name}
        </NameTag>
        <p data-slot='app-row-subtitle' className='truncate text-sm text-muted-foreground'>
          {app.subtitle ?? app.developer}
        </p>
      </ItemContent>
      <ItemActions>
        <span data-slot='app-row-action' className={cn(buttonVariants({ size: 'sm' }), 'uppercase')}>
          {props.label}
        </span>
      </ItemActions>
    </Item>
  )
}
