'use client'

import * as React from 'react'
import { Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs'
import { useDebounceCallback } from 'usehooks-ts'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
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
import { StoreMenu, type StoreMenuOption } from '@/components/storefront/store-menu'
import { Wordmark } from '@/components/storefront/wordmark'
import { Link, usePathname } from '@/i18n/navigation'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * `apps.apple.com`'s navigation in a floating pane of glass, in the macOS Tahoe manner (redesign §7.1).
 *
 * On a desktop it is the rail beside the page, 12px from the window on every side, and the page's own wash runs under it.
 * On an iPad the same sidebar fills the panel its top bar opens, which is glass already, so there it draws none. Nothing
 * inside is glass either: the search field and the rows are plain fills.
 *
 * At the head stands the store switcher: the mark and the name as a link home, then "for <store> ⌄", the App Store's
 * platform switcher with the store filter behind it. Under it the search field, the site's destinations with their glyphs
 * in the key colour, a source's own pages when the reader is inside one, the categories, and the settings at the foot. A
 * row is as tall as a pointer needs, and 44px wherever there is a finger, a laptop's touch screen included. The current one is a tenth of the label colour with its
 * word semibold: every word here reads on the glass over a page of any brightness (the plan's amendment 38).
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

interface SidebarStore {
  label: string
  options: readonly StoreMenuOption[]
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

export interface SidebarGroupItems {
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
  /** The search form under the lockup. */
  search?: SidebarSearch | undefined
  /** One source's own sections, under the primary navigation, when the page is inside that source. */
  sections?: SidebarGroupItems | undefined
  /** The Categories group under the sections. */
  categories?: SidebarGroupItems | undefined
  /**
   * `rail`, the default: the pane beside the page, on a desktop alone. `panel`: the same sidebar filling the pane of
   * glass an iPad's top bar opens, with no page beside it.
   */
  variant?: 'rail' | 'panel' | undefined
  /** The page that explains the site, at the foot over the settings. */
  guide?: SidebarNavItem | undefined
  /** What stands at the foot: the settings, opened by a `SidebarSettingsRow`. */
  settings: React.ReactNode
  className?: string
}

/** A destination's row and a smaller one's. The registry sizes every glyph in a row, so the row says its own. */
const ROW =
  'gap-2.5 rounded-xl px-2.5 py-0 text-foreground hover:bg-muted hover:text-foreground active:bg-muted data-active:bg-foreground/10 data-active:font-semibold data-active:text-foreground data-active:hover:bg-foreground/10 any-pointer-coarse:h-11'
const PRIMARY_ROW = 'h-8.5 text-body [&_svg]:size-4.75'
const QUIET_ROW = 'h-7.5 text-sm [&_svg]:size-4.25'

const GROUP_LABEL = 'truncate px-2.5 pb-1 text-footnote font-semibold text-foreground/75'

/**
 * A list of section links. A `nav` landmark where the group is one of the page's navigations, and a plain group
 * for a source's own sections, which are part of where the reader is and not a second navigation.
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
              className={cn(ROW, props.primary === true ? PRIMARY_ROW : QUIET_ROW)}
            >
              {/* apps.apple.com's glyphs are filled; the heavier stroke is the nearest an outline set gets. */}
              <Icon
                icon={item.icon}
                strokeWidth={props.primary === true ? 2 : 1.7}
                className={props.primary === true ? 'text-primary' : 'text-muted-foreground'}
              />
              <span>{item.label}</span>
            </SidebarMenuButton>
            {item.badge === undefined ? null : (
              <SidebarMenuBadge className='inset-y-0 h-full pe-1.5 text-foreground/75 peer-data-[size=default]/menu-button:top-0'>
                {item.badge}
              </SidebarMenuBadge>
            )}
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
 * The form and its field: a pill, on a fill of the label colour rather than on glass, because the sidebar under it is
 * glass. Its placeholder is stronger than the secondary label, which is short of AA on that fill in dark.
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
      className='px-3.5'
      onSubmit={props.onSubmit}
    >
      <InputGroup className='h-9 rounded-full border-0 bg-foreground/6 any-pointer-coarse:h-11'>
        <InputGroupAddon className='ps-3'>
          <Icon icon={Search01Icon} size={16} strokeWidth={2.2} className='text-foreground/75' />
        </InputGroupAddon>
        <InputGroupInput
          type='search'
          name='q'
          aria-label={props.search.label}
          placeholder={props.search.placeholder}
          autoComplete='off'
          defaultValue={props.defaultValue}
          onChange={props.onChange === undefined ? undefined : (event) => props.onChange?.(event.currentTarget.value)}
          className='h-full text-sm placeholder:text-foreground/75 any-pointer-coarse:text-base'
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

interface SidebarSettingsRowProps extends Omit<React.ComponentProps<typeof SidebarMenuButton>, 'children'> {
  label: string
}

/** The last row. What opens the settings hands it its behaviour, so it passes that on. */
export function SidebarSettingsRow({ label, className, ...props }: SidebarSettingsRowProps) {
  return (
    <SidebarMenuButton
      type='button'
      {...props}
      // Its own name and not the trigger's, for the focus to find it after a store switch.
      data-slot='sidebar-settings-row'
      className={cn(ROW, QUIET_ROW, className)}
    >
      <Icon icon={Settings01Icon} strokeWidth={1.7} className='text-muted-foreground' />
      <span>{label}</span>
    </SidebarMenuButton>
  )
}

const SHELL = {
  // 236px and its two margins are the 260 of `--dock`. Over the page, whose own controls are positioned as well.
  rail: 'sticky top-3 z-40 m-3 hidden h-[calc(100dvh-var(--spacing)*6)] w-59 shrink-0 self-start rounded-3xl material-bar desktop:flex',
  // The pane starts 12px down, under an iPad's clock, and its first row 8 below that.
  panel: 'flex h-full w-full bg-transparent pt-[max(var(--spacing)*4,calc(env(safe-area-inset-top)-var(--spacing)))]'
}

export function StorefrontSidebar(props: StorefrontSidebarProps) {
  const variant = props.variant ?? 'rail'

  return (
    // The registry's provider is the screen's height, which is more than a panel's.
    <SidebarProvider className={cn(variant === 'panel' && 'h-full min-h-0')}>
      <Sidebar
        collapsible='none'
        data-slot='storefront-sidebar'
        className={cn('gap-4.5 pt-4 pb-3.5 text-foreground', SHELL[variant], props.className)}
      >
        <SidebarHeader data-slot='sidebar-lockup' className='items-start gap-0.5 px-3.5 py-0'>
          {/* Named explicitly: the lockup is a glyph and a name that may be two elements. */}
          <Link
            href={props.homeHref}
            aria-label={props.name}
            className='flex max-w-full items-center gap-2 rounded-xl px-2 py-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 any-pointer-coarse:min-h-11'
          >
            <LogoMark size={28} />
            <Wordmark name={props.name} />
          </Link>
          {/* Under the name, past the mark. */}
          <StoreMenu
            label={props.store.label}
            connective={props.store.connective}
            options={props.store.options}
            className='ms-11 max-w-[calc(100%-var(--spacing)*11)]'
          />
        </SidebarHeader>

        {props.search === undefined ? null : <SearchForm search={props.search} />}

        <SidebarContent className='gap-4.5 px-3.5'>
          <NavGroup label={props.navLabel} items={props.items} primary />

          {props.sections === undefined ? null : (
            <SidebarGroup data-slot='sidebar-sections' className='p-0'>
              <div data-slot='sidebar-group-label' className={GROUP_LABEL}>
                {props.sections.label}
              </div>
              <SidebarGroupContent>
                <NavGroup label={props.sections.label} items={props.sections.items} landmark={false} />
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {props.categories === undefined || props.categories.items.length === 0 ? null : (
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

        <SidebarFooter data-slot='sidebar-settings' className='gap-0.5 px-3.5 py-0'>
          {props.guide === undefined ? null : (
            <NavGroup label={props.guide.label} items={[props.guide]} landmark={false} />
          )}
          {props.settings}
        </SidebarFooter>
      </Sidebar>
      {props.children}
    </SidebarProvider>
  )
}
