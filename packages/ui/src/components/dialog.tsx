'use client'

import * as React from 'react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Dialog as DialogPrimitive,
  DialogBackdrop,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive
} from '@ui-sdk/react/dialog'
import { Button } from '@altshelf/ui/components/button'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { OVERLAY_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Dialog(props: React.ComponentProps<typeof DialogPrimitive>) {
  const body = useBody()

  return <DialogPrimitive container={body ?? null} {...props} />
}

function DialogTrigger({
  render,
  'data-slot': slot = 'dialog-trigger',
  ...props
}: React.ComponentProps<typeof DialogTriggerPrimitive> & SlotProps) {
  return <DialogTriggerPrimitive render={slotted('button', slot, render)} {...props} />
}

function DialogClose({
  render,
  'data-slot': slot = 'dialog-close',
  ...props
}: React.ComponentProps<typeof DialogClosePrimitive> & SlotProps) {
  return <DialogClosePrimitive render={slotted('button', slot, render)} {...props} />
}

function DialogOverlay({
  className,
  render,
  'data-slot': slot = 'dialog-overlay',
  ...props
}: React.ComponentProps<typeof DialogBackdrop> & SlotProps) {
  return (
    <DialogBackdrop
      render={slotted('div', slot, render)}
      className={cn(
        OVERLAY_CLASSNAME,
        'isolate duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  overlayProps,
  render,
  'data-slot': slot = 'dialog-content',
  ...props
}: Omit<React.ComponentProps<typeof DialogContentPrimitive>, 'children'> &
  SlotProps & {
    children?: React.ReactNode
    showCloseButton?: boolean
    /** Passed through to the backdrop, so a nested shell can force its own. See `responsive-dialog`. */
    overlayProps?: React.ComponentProps<typeof DialogOverlay> | undefined
  }) {
  if (!useBody()) {
    return null
  }

  return (
    <>
      <DialogOverlay {...overlayProps} />
      <DialogContentPrimitive
        render={slotted('div', slot, render)}
        className={cn(
          'fixed top-1/2 start-1/2 z-50 grid w-full max-w-[calc(100%-var(--spacing)*8)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 gap-6 rounded-4xl bg-popover p-6 text-sm text-popover-foreground shadow-xl ring-1 ring-foreground/5 duration-100 outline-none sm:max-w-md dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogClose render={<Button variant='ghost' className='absolute top-4 end-4 bg-secondary' size='icon-sm' />}>
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            <span className='sr-only'>Close</span>
          </DialogClose>
        )}
      </DialogContentPrimitive>
    </>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='dialog-header' className={cn('flex flex-col gap-1.5', className)} {...props} />
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot='dialog-footer'
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    >
      {children}
      {showCloseButton && <DialogClose render={<Button variant='outline' />}>Close</DialogClose>}
    </div>
  )
}

function DialogTitle({
  className,
  render,
  'data-slot': slot = 'dialog-title',
  ...props
}: React.ComponentProps<typeof DialogTitlePrimitive> & SlotProps) {
  return (
    <DialogTitlePrimitive
      render={slotted('h2', slot, render)}
      className={cn('text-base leading-none font-medium', className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  render,
  'data-slot': slot = 'dialog-description',
  ...props
}: React.ComponentProps<typeof DialogDescriptionPrimitive> & SlotProps) {
  return (
    <DialogDescriptionPrimitive
      render={slotted('p', slot, render)}
      className={cn(
        'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger
}
