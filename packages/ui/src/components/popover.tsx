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
import { OVERLAY_BODY_CLASSNAME, OVERLAY_ZOOM_CLASSNAME } from '@altshelf/ui/lib/overlay'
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

function PopoverContent<Payload = unknown>({
  className,
  children,
  align = 'center',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  // UI SDK's own margin is 8.
  collisionPadding = 5,
  render,
  'data-slot': slot = 'popover-content',
  ...props
}: React.ComponentProps<typeof PopoverContentPrimitive<Payload>> & SlotProps) {
  if (!useBody()) {
    return null
  }

  return (
    <PopoverContentPrimitive<Payload>
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      render={slotted('div', slot, render)}
      className={cn(
        'z-50 flex w-72 origin-(--transform-origin) flex-col gap-4 rounded-3xl p-4 text-sm text-popover-foreground outline-hidden material-glass-thick',
        OVERLAY_ZOOM_CLASSNAME,
        className
      )}
      {...props}
    >
      {(state) => (
        <div
          data-slot='popover-body'
          className={cn('flex min-h-0 flex-1 flex-col gap-[inherit]', OVERLAY_BODY_CLASSNAME)}
        >
          {typeof children === 'function' ? children(state) : children}
        </div>
      )}
    </PopoverContentPrimitive>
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
