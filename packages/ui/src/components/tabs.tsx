'use client'

import * as React from 'react'
import { Tabs as TabsPrimitive, TabsList as TabsListPrimitive, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import { cva, type VariantProps } from 'class-variance-authority'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Tabs({
  className,
  orientation = 'horizontal',
  // The arrows move between the tabs and Enter chooses one, as they always have here.
  activation = 'manual',
  render,
  'data-slot': slot = 'tabs',
  ...props
}: React.ComponentProps<typeof TabsPrimitive> & SlotProps) {
  return (
    <TabsPrimitive
      render={slotted('div', slot, render)}
      orientation={orientation}
      activation={activation}
      className={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-full p-1 text-muted-foreground group-data-horizontal/tabs:h-9 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col group-data-vertical/tabs:rounded-2xl data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
)

function TabsList({
  className,
  variant = 'default',
  render,
  'data-slot': slot = 'tabs-list',
  ...props
}: React.ComponentProps<typeof TabsListPrimitive> & SlotProps & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsListPrimitive
      render={slotted('div', slot, render)}
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  render,
  'data-slot': slot = 'tabs-trigger',
  ...props
}: React.ComponentProps<typeof TabsTab> & SlotProps) {
  return (
    <TabsTab
      render={slotted('button', slot, render)}
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-2 rounded-full border border-transparent! px-3 py-1 text-sm font-medium whitespace-nowrap text-foreground transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start group-data-vertical/tabs:rounded-2xl group-data-vertical/tabs:px-3 group-data-vertical/tabs:py-1.5 hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-selected:bg-transparent dark:group-data-[variant=line]/tabs-list:data-selected:border-transparent dark:group-data-[variant=line]/tabs-list:data-selected:bg-transparent',
        'data-selected:bg-background data-selected:text-foreground dark:data-selected:border-input dark:data-selected:bg-input/30 dark:data-selected:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-end-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-selected:after:opacity-100',
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  render,
  'data-slot': slot = 'tabs-content',
  ...props
}: React.ComponentProps<typeof TabsPanel> & SlotProps) {
  return (
    <TabsPanel
      render={slotted('div', slot, render)}
      className={cn('flex-1 text-sm outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsList, tabsListVariants, TabsTrigger }
