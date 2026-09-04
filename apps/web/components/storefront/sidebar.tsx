'use client'

import type * as React from 'react'
import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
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
  /** The source's name, set as its lockup. */
  name: string
  navLabel: string
  items: readonly SidebarNavItem[]
  store: SidebarChoice<StoreFilter>
  appearance: SidebarChoice<'system' | 'light' | 'dark'>
  linkHref?: string
  linkLabel?: string
  className?: string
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

        <SidebarContent className='px-6'>
          <nav aria-label={props.navLabel}>
            <SidebarMenu>
              {props.items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    render={<Link href={item.href} aria-current={item.current === true ? 'page' : undefined} />}
                    isActive={item.current === true}
                  >
                    <Icon icon={item.icon} size={18} strokeWidth={1.75} className='text-primary' />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.badge === undefined ? null : <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </nav>

          <SidebarGroup className='px-0 pt-4'>
            <StoreSwitch label={props.store.label} options={props.store.options} variant='rows' />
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
