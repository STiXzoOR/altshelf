'use client'

import * as React from 'react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Dialog as SheetPrimitive,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from '@ui-sdk/react/dialog'
import { Button } from '@altshelf/ui/components/button'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { OVERLAY_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Sheet(props: React.ComponentProps<typeof SheetPrimitive>) {
  const body = useBody()

  return <SheetPrimitive container={body ?? null} {...props} />
}

function SheetTrigger({
  render,
  'data-slot': slot = 'sheet-trigger',
  ...props
}: React.ComponentProps<typeof DialogTrigger> & SlotProps) {
  return <DialogTrigger render={slotted('button', slot, render)} {...props} />
}

function SheetClose({
  render,
  'data-slot': slot = 'sheet-close',
  ...props
}: React.ComponentProps<typeof DialogClose> & SlotProps) {
  return <DialogClose render={slotted('button', slot, render)} {...props} />
}

function SheetOverlay({
  className,
  render,
  'data-slot': slot = 'sheet-overlay',
  ...props
}: React.ComponentProps<typeof DialogBackdrop> & SlotProps) {
  return (
    <DialogBackdrop
      render={slotted('div', slot, render)}
      className={cn(
        OVERLAY_CLASSNAME,
        'transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0',
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = 'right',
  showCloseButton = true,
  overlayProps,
  render,
  'data-slot': slot = 'sheet-content',
  ...props
}: Omit<React.ComponentProps<typeof DialogContent>, 'children'> &
  SlotProps & {
    children?: React.ReactNode
    side?: 'top' | 'right' | 'bottom' | 'left'
    showCloseButton?: boolean
    /** The backdrop's own props — a sheet that must not dim what it leaves uncovered passes a class here. */
    overlayProps?: React.ComponentProps<typeof SheetOverlay> | undefined
  }) {
  if (!useBody()) {
    return null
  }

  return (
    <>
      <SheetOverlay {...overlayProps} />
      <DialogContent
        render={slotted('div', slot, render)}
        data-side={side}
        className={cn(
          'fixed z-50 flex flex-col bg-popover bg-clip-padding text-sm text-popover-foreground shadow-xl transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-e data-[side=left]:data-ending-style:translate-x-[-2.5rem] rtl:data-[side=left]:data-ending-style:-translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] rtl:data-[side=left]:data-starting-style:-translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-s data-[side=right]:data-ending-style:translate-x-[2.5rem] rtl:data-[side=right]:data-ending-style:-translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] rtl:data-[side=right]:data-starting-style:-translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm',
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetClose render={<Button variant='ghost' className='absolute top-4 end-4 bg-secondary' size='icon-sm' />}>
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            <span className='sr-only'>Close</span>
          </SheetClose>
        )}
      </DialogContent>
    </>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='sheet-header' className={cn('flex flex-col gap-1.5 p-6', className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='sheet-footer' className={cn('mt-auto flex flex-col gap-2 p-6', className)} {...props} />
}

function SheetTitle({
  className,
  render,
  'data-slot': slot = 'sheet-title',
  ...props
}: React.ComponentProps<typeof DialogTitle> & SlotProps) {
  return (
    <DialogTitle
      render={slotted('h2', slot, render)}
      className={cn('text-base font-medium text-foreground', className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  render,
  'data-slot': slot = 'sheet-description',
  ...props
}: React.ComponentProps<typeof DialogDescription> & SlotProps) {
  return (
    <DialogDescription
      render={slotted('p', slot, render)}
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger }
