'use client'

import * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs'
import { useDebounceCallback } from 'usehooks-ts'
import { Icon } from '@altshelf/ui/components/icon'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@altshelf/ui/components/input-group'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider
} from '@altshelf/ui/components/sidebar'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import type { SegmentedOption } from '@/components/storefront/segmented'
import { StoreMenu } from '@/components/storefront/store-menu'
import { ThemeToggle } from '@/components/storefront/theme-toggle'
import { Wordmark } from '@/components/storefront/wordmark'
import type { StoreFilter } from '@/hooks/use-store'
import { Link, usePathname } from '@/i18n/navigation'

/**
 * `apps.apple.com`'s navigation, from `sm` (spec §20.5). Below it the phone's bars do this job.
 *
 * 260px on the sidebar ground with a hairline on its inline end. The header is the lockup — the site's name as a
 * link home, then "for <store> ⌄", which is the App Store's platform switcher with the store filter behind it —
 * and under it the bordered search field. Rows are the App Store's: 32px, rounded at 6, 4px of padding, a 24px box
 * holding a 20px glyph in the key colour, the label at title-3; the selected one sits on the selected ground at
 * medium weight and nothing else changes. Group labels are footnote, semibold, secondary. The foot holds the
 * appearance control.
 *
 * It renders `collapsible="none"`, because a storefront sidebar is always there: there is no trigger to collapse
 * it and no state to remember. The provider is included here rather than left to the app because the primitive
 * calls `useSidebar` before it branches on `collapsible`, and a sidebar that throws unless something above it
 * remembered a provider is a sidebar that cannot be rendered in a story. ADR 0032: the registry's `sidebar_state`
 * cookie is gone; a cookie read makes every page dynamic and defeats §7.2's static shell.
 *
 * The search form is a plain GET to the caller's destination — a search from the sidebar works before hydration
 * and without JavaScript, and the query lands in the URL where §7.4 keeps every filter. `sections` is one source's
 * own pages, listed under the hub's when the reader is inside that source — the hub stays the hub, and the source
 * is a group in it, as a developer page on the App Store never replaces the App Store's own sidebar.
 */
export interface SidebarNavItem {
  href: string
  label: string
  icon: IconSvgElement
  current?: boolean
  /** A count beside the section — how many apps a source carries. */
  badge?: string
}

interface SidebarChoice<Value extends string> {
  label: string
  options: readonly SegmentedOption<Value>[]
}

interface SidebarStore extends SidebarChoice<StoreFilter> {
  /** The word between the site's name and the store's in the lockup: "for". */
  connective?: string | undefined
}

interface SidebarSearch {
  /** What the field searches, for a reader. A label, not a placeholder. */
  label: string
  placeholder: string
  /** Where the form submits `q`, with the locale's prefix already on it. */
  action: string
  /** The same route without the prefix, as `usePathname` reports it, so the field knows when it is already there. */
  path: string
}

interface SidebarGroupItems {
  label: string
  items: readonly SidebarNavItem[]
}

interface StorefrontSidebarProps {
  /**
   * The page beside the sidebar.
   *
   * `SidebarProvider` is a `w-full` flex row, so it is the layout rather than a column in one: rendering it as a
   * sibling of the content gives it the whole width and squeezes the content to nothing. The registry expects it
   * to wrap the page, and so does this.
   */
  children?: React.ReactNode
  homeHref: string
  /** The site's name, set as its lockup. */
  name: string
  navLabel: string
  items: readonly SidebarNavItem[]
  /** The store filter, as the lockup's menu. */
  store: SidebarStore
  appearance: SidebarChoice<'system' | 'light' | 'dark'>
  /** The search form under the lockup. */
  search?: SidebarSearch | undefined
  /** One source's own sections, under the primary navigation, when the page is inside that source. */
  sections?: SidebarGroupItems | undefined
  /** The Categories group under the sections. */
  categories?: SidebarGroupItems | undefined
  /**
   * `rail`, the default: the 260px column beside the page from `sm`, hidden below it. `drawer`: the same column
   * filling the sheet the phone's menu bar opens, with no page beside it.
   */
  variant?: 'rail' | 'drawer' | undefined
  linkHref?: string
  linkLabel?: string
  className?: string
}

/**
 * `.navigation-item`: 32px, `--global-border-radius`'s 6, 4px of padding, 2px between rows. The registry's
 * button is a 36px pill with 12px of padding; every one of those is overridden here rather than by a variant,
 * because the App Store's row is the only row this sidebar draws.
 */
/** `.navigation-item`: 32px, rounded at 6, 4px of padding, the label at title-3 — and no ground under the pointer,
 * which the App Store's rows do not have; only the selected row is on the accent. */
const ROW =
  'h-8 gap-1 rounded-sm p-1 text-title-3 hover:bg-transparent hover:text-sidebar-foreground data-active:hover:bg-sidebar-accent [&_svg]:size-5'

/** `.navigation__header` group labels: `--footnote-emphasized` in the secondary label, a hair inside the row. */
const GROUP_LABEL = 'px-0.5 pt-4.75 pb-1 text-footnote font-semibold text-muted-foreground'

/**
 * A list of section links. A `nav` landmark where the group is one of the page's navigations, and a plain group
 * for a source's own sections: the phone's nav bar is already the landmark named for the source, and two
 * landmarks with one name is an axe failure and a reader's confusion.
 */
interface NavGroupProps {
  label: string
  items: readonly SidebarNavItem[]
  /** `false` for a group that must not be a landmark of its own. */
  landmark?: boolean
  /** The site's own destinations, prefetched on sight. A longer list waits for the reader to reach a row. */
  primary?: boolean
}

function NavGroup(props: NavGroupProps) {
  const Group = props.landmark === false ? 'div' : 'nav'
  const Row = props.primary === true ? Link : IntentLink

  return (
    <Group aria-label={props.label}>
      <SidebarMenu className='gap-0.5'>
        {props.items.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              render={<Row href={item.href} aria-current={item.current === true ? 'page' : undefined} />}
              isActive={item.current === true}
              className={ROW}
            >
              {/* `.navigation-item__icon`: a 24px box, the glyph 20 wide in the key colour. apps.apple.com's
                  glyphs are filled; the heavier stroke is the nearest an outline set gets. */}
              <span data-slot='sidebar-glyph' className='flex size-6 shrink-0 items-center justify-center'>
                <Icon icon={item.icon} size={20} strokeWidth={2} className='text-primary' />
              </span>
              <span>{item.label}</span>
            </SidebarMenuButton>
            {item.badge === undefined ? null : <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </Group>
  )
}

/** `false` on the server and during hydration, `true` once the client has taken over: the store never changes. */
const subscribe = () => () => {}
const onClient = () => true
const onServer = () => false

/** How long the field waits after a keystroke before the address changes: the browse page's own 150ms. */
const SEARCH_DEBOUNCE_MS = 150

interface SearchFormProps {
  search: SidebarSearch
}

interface SearchFieldProps {
  search: SidebarSearch
  /** The query the field opens with, on the results route. */
  defaultValue?: string | undefined
  onChange?: ((value: string) => void) | undefined
  onSubmit?: ((event: React.FormEvent<HTMLFormElement>) => void) | undefined
}

/**
 * The form and its field: `.search-input`, white, a hairline border, rounded at 4, 32px tall, a 12px glass 10px in. In
 * dark it is a translucent step up, because the card is opaque there and nearly the sidebar's own grey.
 */
function SearchField(props: SearchFieldProps) {
  // Written on the form so a test can wait for the field to be listening before it types (`search-field` does the same).
  const hydrated = React.useSyncExternalStore(subscribe, onClient, onServer)

  return (
    <form
      role='search'
      aria-label={props.search.label}
      action={props.search.action}
      method='get'
      data-slot='sidebar-search'
      data-hydrated={hydrated ? 'true' : undefined}
      className='px-6 py-2.75'
      onSubmit={props.onSubmit}
    >
      <InputGroup className='h-8 rounded-xs border-input bg-card dark:bg-muted'>
        <InputGroupAddon className='ps-2.5'>
          <Icon icon={Search01Icon} size={12} strokeWidth={2} className='text-foreground/65' />
        </InputGroupAddon>
        <InputGroupInput
          type='search'
          name='q'
          aria-label={props.search.label}
          placeholder={props.search.placeholder}
          autoComplete='off'
          defaultValue={props.defaultValue}
          onChange={props.onChange === undefined ? undefined : (event) => props.onChange?.(event.currentTarget.value)}
          className='h-full text-callout placeholder:text-foreground/55'
        />
      </InputGroup>
    </form>
  )
}

/**
 * The field on the results route: the App Store's. The query is the address (§7.4), so the field carries the query
 * the page was reached on, and typing writes it back — `push`, so the back button restores the previous query —
 * while the island bound to the same key shows the results without a navigation.
 *
 * Reading the address is what makes this its own component under `Suspense`: a client component that reads
 * `useSearchParams` outside a boundary turns the static shell of every page it sits on into a dynamic one (§7.2),
 * and the sidebar sits on all of them. Only the results route mounts it.
 */
function LiveSearchForm(props: SearchFormProps) {
  // The page goes with the query: page three of the old search is not page three of the new one.
  const [state, setState] = useQueryStates(
    { q: parseAsString.withDefault(''), page: parseAsInteger.withDefault(1) },
    { history: 'push' }
  )
  // A keystroke is shallow: the island reads the address and fetches. Clearing is not: a reader who arrived at
  // `?q=…` was never handed the shelves, and only the server can render them (2026-09-07).
  const setQuery = (value: string | null) =>
    setState({ q: value, page: null }, value === null ? { shallow: false } : {})
  const search = useDebounceCallback((value: string) => void setQuery(value === '' ? null : value), SEARCH_DEBOUNCE_MS)

  return (
    <SearchField
      search={props.search}
      defaultValue={state.q}
      onChange={search}
      onSubmit={(event) => {
        event.preventDefault()
        search.cancel()
        const value = new FormData(event.currentTarget).get('q')
        void setQuery(typeof value === 'string' && value !== '' ? value : null)
      }}
    />
  )
}

/**
 * The search form under the lockup.
 *
 * A plain GET to the results route from any other page, so a search works before hydration and reads no address;
 * the live field on the results route itself, behind a boundary whose fallback is the same plain form.
 */
function SearchForm(props: SearchFormProps) {
  const pathname = usePathname()

  if (pathname !== props.search.path) {
    return <SearchField search={props.search} />
  }

  return (
    <React.Suspense fallback={<SearchField search={props.search} />}>
      <LiveSearchForm search={props.search} />
    </React.Suspense>
  )
}

export function StorefrontSidebar(props: StorefrontSidebarProps) {
  return (
    // The registry's provider is the viewport's height; inside a drawer that starts under the 44px bar it is the
    // drawer's, or the appearance control at its foot sits below the screen's edge (2026-09-07).
    <SidebarProvider className={props.variant === 'drawer' ? 'h-full min-h-0' : undefined}>
      <Sidebar
        collapsible='none'
        data-slot='storefront-sidebar'
        className={cn(
          props.variant === 'drawer'
            ? 'flex h-full w-full'
            : 'sticky top-0 hidden h-dvh w-65 shrink-0 self-start border-e border-sidebar-border sm:flex',
          props.className
        )}
      >
        {/* `.navigation__header`: a 55px lockup row, then the search in an 11px band, in the App Store's 25px inset. */}
        <SidebarHeader data-slot='sidebar-lockup' className='h-13.75 justify-center gap-0 px-6 py-0'>
          <div className='flex min-w-0 flex-wrap items-baseline gap-x-1.5'>
            {/* Named explicitly: the lockup splits the name across two elements, and an accessible-name
                computation joins those without the space between them. */}
            <Link href={props.homeHref} aria-label={props.name} className='inline-flex items-baseline'>
              <Wordmark name={props.name} />
            </Link>
            <StoreMenu label={props.store.label} connective={props.store.connective} options={props.store.options} />
          </div>
        </SidebarHeader>

        {props.search === undefined ? null : <SearchForm search={props.search} />}

        <SidebarContent className='gap-0 px-6 pt-2.25'>
          <NavGroup label={props.navLabel} items={props.items} primary />

          {props.sections === undefined ? null : (
            <SidebarGroup data-slot='sidebar-sections' className='p-0'>
              <div data-slot='sidebar-group-label' className={cn(GROUP_LABEL, 'truncate')}>
                {props.sections.label}
              </div>
              <SidebarGroupContent>
                <NavGroup label={props.sections.label} items={props.sections.items} landmark={false} />
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {props.categories === undefined ? null : (
            <SidebarGroup data-slot='sidebar-categories' className='p-0'>
              <div data-slot='sidebar-group-label' className={GROUP_LABEL}>
                {props.categories.label}
              </div>
              <SidebarGroupContent>
                <NavGroup label={props.categories.label} items={props.categories.items} />
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter className='gap-3 px-6 pb-5'>
          <ThemeToggle label={props.appearance.label} options={props.appearance.options} />
          {props.linkHref === undefined || props.linkLabel === undefined ? null : (
            // The project's own site, which is off this app: an anchor rather than a route.
            <a
              href={props.linkHref}
              rel='noopener noreferrer'
              className='text-callout text-muted-foreground hover:text-primary'
            >
              {props.linkLabel}
            </a>
          )}
        </SidebarFooter>
      </Sidebar>
      {props.children}
    </SidebarProvider>
  )
}
