'use client'

import * as React from 'react'
import { ArrowRight01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger
} from '@ui-sdk/react/menu'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function DropdownMenu({
  // The page behind an open menu keeps its place, and a press on it only closes the menu.
  modal = true,
  ...props
}: React.ComponentProps<typeof Menu>) {
  const body = useBody()

  return <Menu container={body ?? null} modal={modal} {...props} />
}

function DropdownMenuTrigger({
  render,
  'data-slot': slot = 'dropdown-menu-trigger',
  ...props
}: React.ComponentProps<typeof MenuTrigger> & SlotProps) {
  return <MenuTrigger render={slotted('button', slot, render)} {...props} />
}

function DropdownMenuContent({
  className,
  align = 'start',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  // UI SDK's own margin is 8.
  collisionPadding = 5,
  render,
  'data-slot': slot = 'dropdown-menu-content',
  ...props
}: React.ComponentProps<typeof MenuContent> & SlotProps) {
  if (!useBody()) {
    return null
  }

  return (
    <MenuContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      render={slotted('div', slot, render)}
      className={cn(
        'z-50 max-h-(--available-height) w-(--anchor-width) min-w-48 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-3xl p-1.5 text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95 animate-none! relative bg-popover/70 before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:backdrop-blur-2xl before:backdrop-saturate-150 **:data-[slot$=-item]:focus:bg-foreground/10 **:data-[slot$=-item]:data-highlighted:bg-foreground/10 **:data-[slot$=-separator]:bg-foreground/5 **:data-[slot$=-trigger]:focus:bg-foreground/10 **:data-[slot$=-trigger]:aria-expanded:bg-foreground/10! **:data-[variant=destructive]:focus:bg-foreground/10! **:data-[variant=destructive]:text-accent-foreground! **:data-[variant=destructive]:**:text-accent-foreground!',
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuGroup({
  render,
  'data-slot': slot = 'dropdown-menu-group',
  ...props
}: React.ComponentProps<typeof MenuGroup> & SlotProps) {
  return <MenuGroup render={slotted('div', slot, render)} {...props} />
}

function DropdownMenuLabel({
  className,
  inset,
  render,
  'data-slot': slot = 'dropdown-menu-label',
  ...props
}: React.ComponentProps<typeof MenuGroupLabel> &
  SlotProps & {
    inset?: boolean
  }) {
  return (
    <MenuGroupLabel
      render={slotted('div', slot, render)}
      data-inset={inset}
      className={cn('px-3 py-2.5 text-xs text-muted-foreground data-inset:ps-9.5', className)}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = 'default',
  render,
  'data-slot': slot = 'dropdown-menu-item',
  ...props
}: React.ComponentProps<typeof MenuItem> &
  SlotProps & {
    inset?: boolean
    variant?: 'default' | 'destructive'
  }) {
  return (
    <MenuItem
      render={slotted('div', slot, render)}
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item relative flex cursor-default items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:ps-9.5 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuSub(props: React.ComponentProps<typeof MenuSub>) {
  return <MenuSub {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  render,
  'data-slot': slot = 'dropdown-menu-sub-trigger',
  ...props
}: Omit<React.ComponentProps<typeof MenuSubTrigger>, 'children'> &
  SlotProps & {
    children?: React.ReactNode
    inset?: boolean
  }) {
  return (
    <MenuSubTrigger
      render={slotted('div', slot, render)}
      data-inset={inset}
      className={cn(
        "flex cursor-default items-center gap-2 rounded-2xl px-3 py-2 text-sm font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:ps-9.5 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className='rtl:rotate-180 ms-auto' />
    </MenuSubTrigger>
  )
}

function DropdownMenuSubContent({
  align = 'start',
  alignOffset = -3,
  side = 'inline-end',
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot='dropdown-menu-sub-content'
      className={cn(
        'w-auto min-w-36 rounded-3xl p-1.5 text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 animate-none! relative bg-popover/70 before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:backdrop-blur-2xl before:backdrop-saturate-150 **:data-[slot$=-item]:focus:bg-foreground/10 **:data-[slot$=-item]:data-highlighted:bg-foreground/10 **:data-[slot$=-separator]:bg-foreground/5 **:data-[slot$=-trigger]:focus:bg-foreground/10 **:data-[slot$=-trigger]:aria-expanded:bg-foreground/10! **:data-[variant=destructive]:focus:bg-foreground/10! **:data-[variant=destructive]:text-accent-foreground! **:data-[variant=destructive]:**:text-accent-foreground!',
        className
      )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  value,
  checked,
  inset,
  render,
  'data-slot': slot = 'dropdown-menu-checkbox-item',
  ...props
}: Omit<React.ComponentProps<typeof MenuCheckboxItem>, 'children' | 'value'> &
  SlotProps & {
    children?: React.ReactNode
    /** What the menu tells its ticked items apart by. An item that answers to its own `checked` needs none. */
    value?: string
    inset?: boolean
  }) {
  const id = React.useId()

  return (
    <MenuCheckboxItem
      value={value ?? id}
      render={slotted('div', slot, render)}
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-2.5 rounded-2xl py-2 pe-8 ps-3 text-sm font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:ps-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...(checked === undefined ? {} : { checked })}
      {...props}
    >
      <span
        className='pointer-events-none absolute end-2 flex items-center justify-center'
        data-slot='dropdown-menu-checkbox-item-indicator'
      >
        <MenuItemIndicator>
          <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />
        </MenuItemIndicator>
      </span>
      {children}
    </MenuCheckboxItem>
  )
}

function DropdownMenuRadioGroup({
  render,
  'data-slot': slot = 'dropdown-menu-radio-group',
  ...props
}: React.ComponentProps<typeof MenuRadioGroup> & SlotProps) {
  return <MenuRadioGroup render={slotted('div', slot, render)} {...props} />
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  render,
  'data-slot': slot = 'dropdown-menu-radio-item',
  ...props
}: Omit<React.ComponentProps<typeof MenuRadioItem>, 'children'> &
  SlotProps & {
    children?: React.ReactNode
    inset?: boolean
  }) {
  return (
    <MenuRadioItem
      render={slotted('div', slot, render)}
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-2.5 rounded-2xl py-2 pe-8 ps-3 text-sm font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:ps-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span
        className='pointer-events-none absolute end-2 flex items-center justify-center'
        data-slot='dropdown-menu-radio-item-indicator'
      >
        <MenuItemIndicator>
          <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />
        </MenuItemIndicator>
      </span>
      {children}
    </MenuRadioItem>
  )
}

function DropdownMenuSeparator({
  className,
  render,
  'data-slot': slot = 'dropdown-menu-separator',
  ...props
}: React.ComponentProps<typeof MenuSeparator> & SlotProps) {
  return (
    <MenuSeparator
      render={slotted('div', slot, render)}
      className={cn('-mx-1.5 my-1.5 h-px bg-border/50', className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot='dropdown-menu-shortcut'
      className={cn(
        'ms-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground',
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
}
