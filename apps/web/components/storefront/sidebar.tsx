'use client'

import type * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@altshelf/ui/components/input-group'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider
} from '@altshelf/ui/components/sidebar'
import { cn } from '@altshelf/ui/lib/utils'
import type { SegmentedOption } from '@/components/storefront/segmented'
import { StoreSwitch } from '@/components/storefront/store-switch'
import { ThemeToggle } from '@/components/storefront/theme-toggle'
import { Wordmark } from '@/components/storefront/wordmark'
import type { StoreFilter } from '@/hooks/use-store'
import { Link } from '@/i18n/navigation'

/**
 * The desktop lockup, from `lg`. Below it the tab bar does this job.
 *
 * It renders `collapsible="none"`, because a storefront sidebar is always there: there is no trigger to collapse
 * it and no state to remember. The provider is included here rather than left to the app because the primitive
 * calls `useSidebar` before it branches on `collapsible`, and a sidebar that throws unless something above it
 * remembered a provider is a sidebar that cannot be rendered in a story.
 *
 * ADR 0032: the registry's `sidebar_state` cookie is gone. A cookie read makes every page dynamic and defeats
 * §7.2's static shell.
 *
 * Milestone 4b added what `apps.apple.com`'s sidebar has under its lockup (§19.6): a search form, and a Categories
 * group of links. The form is a plain GET to the caller's destination — a search from the sidebar works before
 * hydration and without JavaScript, and the query lands in the URL where §7.4 keeps every filter.
 *
 * The store switch is a group of rows with a glyph each, under its own label, the way `apps.apple.com` lists
 * iPhone, iPad and Mac with a device glyph beside each: the choice is which client the reader installs with, and
 * the glyph is what makes four short words scannable. `sections` is one source's own pages, listed under the hub's
 * when the reader is inside that source — the hub stays the hub, and the source is a group in it, as a developer
 * page on the App Store never replaces the App Store's own sidebar.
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

interface SidebarSearch {
  /** What the field searches, for a reader. A label, not a placeholder. */
  label: string
  placeholder: string
  /** Where the form submits `q`, with the locale's prefix already on it. */
  action: string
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
  children: React.ReactNode
  homeHref: string
  /** The site's name, set as its lockup. */
  name: string
  navLabel: string
  items: readonly SidebarNavItem[]
  store: SidebarChoice<StoreFilter>
  appearance: SidebarChoice<'system' | 'light' | 'dark'>
  /** The search form under the lockup. */
  search?: SidebarSearch | undefined
  /** One source's own sections, under the primary navigation, when the page is inside that source. */
  sections?: SidebarGroupItems | undefined
  /** The Categories group under the sections. */
  categories?: SidebarGroupItems | undefined
  linkHref?: string
  linkLabel?: string
  className?: string
}

/** apps.apple.com's sidebar row measures 207 × 30 with an 8px radius; the registry's 36px pill is not it. */
const ROW = 'h-8 rounded-md'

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
}

function NavGroup(props: NavGroupProps) {
  const Group = props.landmark === false ? 'div' : 'nav'

  return (
    <Group aria-label={props.label}>
      <SidebarMenu>
        {props.items.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              render={<Link href={item.href} aria-current={item.current === true ? 'page' : undefined} />}
              isActive={item.current === true}
              className={ROW}
            >
              {/* apps.apple.com's glyphs are filled; the heavier stroke is the nearest an outline set gets. */}
              <Icon icon={item.icon} size={18} strokeWidth={2} className='text-primary' />
              <span>{item.label}</span>
            </SidebarMenuButton>
            {item.badge === undefined ? null : <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </Group>
  )
}

export function StorefrontSidebar(props: StorefrontSidebarProps) {
  return (
    <SidebarProvider>
      <Sidebar
        collapsible='none'
        data-slot='storefront-sidebar'
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 self-start border-e border-sidebar-border lg:flex',
          props.className
        )}
      >
        <SidebarHeader className='px-6 pt-5 pb-3'>
          {/* Named explicitly: the lockup splits the name across two elements, and an accessible-name
              computation joins those without the space between them. */}
          <Link href={props.homeHref} aria-label={props.name} className='flex items-center gap-2.5'>
            <Wordmark name={props.name} />
          </Link>
        </SidebarHeader>

        {props.search === undefined ? null : (
          <form
            role='search'
            aria-label={props.search.label}
            action={props.search.action}
            method='get'
            data-slot='sidebar-search'
            className='px-6 pb-2'
          >
            {/* apps.apple.com's field: white, a hairline border, rounded at a few pixels, 32px tall. */}
            <InputGroup className='h-8 rounded-md border-input bg-background'>
              <InputGroupAddon>
                <Icon icon={Search01Icon} size={14} strokeWidth={2} />
              </InputGroupAddon>
              <InputGroupInput
                type='search'
                name='q'
                aria-label={props.search.label}
                placeholder={props.search.placeholder}
                autoComplete='off'
                className='text-sm'
              />
            </InputGroup>
          </form>
        )}

        <SidebarContent className='px-6'>
          <NavGroup label={props.navLabel} items={props.items} />

          {props.sections === undefined ? null : (
            <SidebarGroup data-slot='sidebar-sections' className='px-0 pt-2'>
              <SidebarGroupLabel className='truncate'>{props.sections.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <NavGroup label={props.sections.label} items={props.sections.items} landmark={false} />
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {props.categories === undefined ? null : (
            <SidebarGroup data-slot='sidebar-categories' className='px-0 pt-2'>
              <SidebarGroupLabel>{props.categories.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <NavGroup label={props.categories.label} items={props.categories.items} />
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          <SidebarGroup data-slot='sidebar-store' className='px-0 pt-2'>
            <SidebarGroupLabel>{props.store.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <StoreSwitch label={props.store.label} options={props.store.options} variant='rows' />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className='gap-3 px-6 pb-5'>
          <ThemeToggle label={props.appearance.label} options={props.appearance.options} />
          {props.linkHref === undefined || props.linkLabel === undefined ? null : (
            // The project's own site, which is off this app: an anchor rather than a route.
            <a
              href={props.linkHref}
              rel='noopener noreferrer'
              className='text-sm text-muted-foreground hover:text-primary'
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
