'use client'

import * as React from 'react'
import {
  Dialog as DialogPrimitive,
  DialogBackdrop,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive
} from '@ui-sdk/react/dialog'
import { CloseMark } from '@altshelf/ui/components/close-mark'
import { useBody } from '@altshelf/ui/hooks/use-body'
import {
  OVERLAY_BODY_CLASSNAME,
  OVERLAY_CLASSNAME,
  OVERLAY_UNDER_CLASSNAME,
  OVERLAY_ZOOM_CLASSNAME
} from '@altshelf/ui/lib/overlay'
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

/** A dialog's own Close, with its word for a reader who listens. */
function DialogCloseButton({
  label,
  className,
  ...props
}: React.ComponentProps<typeof DialogClose> & { label: string }) {
  return <DialogClose aria-label={label} render={<CloseMark className={cn(className)} />} {...props} />
}

/** A Close and its word come together: the package knows no language to say it in. */
type CloseProps = { showCloseButton?: true; closeLabel: string } | { showCloseButton: false; closeLabel?: undefined }

function DialogContent({
  className,
  children,
  showCloseButton = true,
  closeLabel,
  surface = 'glass',
  overlayProps,
  render,
  'data-slot': slot = 'dialog-content',
  ...props
}: Omit<React.ComponentProps<typeof DialogContentPrimitive>, 'children'> &
  SlotProps &
  CloseProps & {
    children?: React.ReactNode
    /** `none` for a dialog that is its content alone, such as a picture. */
    surface?: 'glass' | 'none'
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
          'fixed top-1/2 start-1/2 z-50 flex max-h-[calc(100dvh-var(--spacing)*8)] w-full max-w-[calc(100%-var(--spacing)*8)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-4xl p-6 text-sm text-popover-foreground outline-none sm:max-w-md',
          // In the middle of what the on-screen keyboard leaves, which UI SDK measures: `dvh` does not know of a keyboard.
          // While a reader has zoomed in it stands as without one, or it would have no room for a field, and would follow
          // their panning so that its ends were never reached. The part on screen is narrower than the page only then.
          'data-keyboard:[--dialog-zoomed:min(100dvh,calc(max(0px,100vw-var(--visual-viewport-width)-1px)*99))] data-keyboard:[--dialog-middle:calc(var(--visual-viewport-top)+var(--visual-viewport-height)/2)]',
          'data-keyboard:top-[clamp(calc(var(--dialog-middle)-var(--dialog-zoomed)),50%,calc(var(--dialog-middle)+var(--dialog-zoomed)))] data-keyboard:max-h-[calc(min(100dvh,var(--visual-viewport-height)+var(--dialog-zoomed))-var(--spacing)*8)]',
          surface === 'glass' && 'material-glass-thick',
          OVERLAY_ZOOM_CLASSNAME,
          OVERLAY_UNDER_CLASSNAME,
          className
        )}
        {...props}
      >
        <div
          data-slot='dialog-body'
          className={cn('flex min-h-0 flex-1 flex-col gap-[inherit]', OVERLAY_BODY_CLASSNAME)}
        >
          {children}
          {showCloseButton && closeLabel !== undefined && <DialogCloseButton label={closeLabel} />}
        </div>
      </DialogContentPrimitive>
    </>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='dialog-header' className={cn('flex flex-col gap-1.5', className)} {...props} />
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='dialog-footer'
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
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
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger
}
