'use client'

import * as React from 'react'
import {
  Popover as PopoverPrimitive,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription as PopoverDescriptionPrimitive,
  PopoverTitle as PopoverTitlePrimitive,
  PopoverTrigger as PopoverTriggerPrimitive
} from '@ui-sdk/react/popover'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Popover(props: React.ComponentProps<typeof PopoverPrimitive>) {
  const body = useBody()

  return <PopoverPrimitive container={body ?? null} {...props} />
}

function PopoverTrigger({
  render,
  'data-slot': slot = 'popover-trigger',
  ...props
}: React.ComponentProps<typeof PopoverTriggerPrimitive> & SlotProps) {
  return <PopoverTriggerPrimitive render={slotted('button', slot, render)} {...props} />
}

function PopoverContent({
  className,
  align = 'center',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  // UI SDK's own margin is 8.
  collisionPadding = 5,
  render,
  'data-slot': slot = 'popover-content',
  ...props
}: React.ComponentProps<typeof PopoverContentPrimitive> & SlotProps) {
  if (!useBody()) {
    return null
  }

  return (
    <PopoverContentPrimitive
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      render={slotted('div', slot, render)}
      className={cn(
        'z-50 flex w-72 origin-(--transform-origin) flex-col gap-4 rounded-3xl bg-popover p-4 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/5 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
        className
      )}
      {...props}
    />
  )
}

function PopoverHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='popover-header' className={cn('flex flex-col gap-1 text-sm', className)} {...props} />
}

function PopoverTitle({
  className,
  render,
  'data-slot': slot = 'popover-title',
  ...props
}: React.ComponentProps<typeof PopoverTitlePrimitive> & SlotProps) {
  return (
    <PopoverTitlePrimitive
      render={slotted('h2', slot, render)}
      className={cn('text-base font-medium', className)}
      {...props}
    />
  )
}

function PopoverDescription({
  className,
  render,
  'data-slot': slot = 'popover-description',
  ...props
}: React.ComponentProps<typeof PopoverDescriptionPrimitive> & SlotProps) {
  return (
    <PopoverDescriptionPrimitive
      render={slotted('p', slot, render)}
      className={cn('text-muted-foreground', className)}
      {...props}
    />
  )
}

export { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger }
