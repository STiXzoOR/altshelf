'use client'

import * as React from 'react'
import {
  AlertDialog as AlertDialogPrimitive,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger as AlertDialogTriggerPrimitive
} from '@ui-sdk/react/alert-dialog'
import { Button } from '@altshelf/ui/components/button'
import { useBody } from '@altshelf/ui/hooks/use-body'
import {
  OVERLAY_BODY_CLASSNAME,
  OVERLAY_CLASSNAME,
  OVERLAY_UNDER_CLASSNAME,
  OVERLAY_ZOOM_CLASSNAME
} from '@altshelf/ui/lib/overlay'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

/** Shared with `ResponsiveAlertDialog`, which asks the same question through a dialog that can present as a sheet. */
const ALERT_CONTENT_CLASSNAME = cn(
  'group/alert-dialog-content fixed top-1/2 start-1/2 z-50 flex max-h-[calc(100dvh-var(--spacing)*8)] w-full -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 flex-col gap-6 rounded-4xl p-6 text-popover-foreground outline-none material-glass-thick data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-md',
  OVERLAY_ZOOM_CLASSNAME,
  OVERLAY_UNDER_CLASSNAME
)
const ALERT_TITLE_CLASSNAME =
  'text-lg font-medium sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2'
const ALERT_DESCRIPTION_CLASSNAME =
  'text-sm text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground'

function AlertDialog(props: React.ComponentProps<typeof AlertDialogPrimitive>) {
  const body = useBody()

  return <AlertDialogPrimitive container={body ?? null} {...props} />
}

function AlertDialogTrigger({
  render,
  'data-slot': slot = 'alert-dialog-trigger',
  ...props
}: React.ComponentProps<typeof AlertDialogTriggerPrimitive> & SlotProps) {
  return <AlertDialogTriggerPrimitive render={slotted('button', slot, render)} {...props} />
}

function AlertDialogOverlay({
  className,
  render,
  'data-slot': slot = 'alert-dialog-overlay',
  ...props
}: React.ComponentProps<typeof AlertDialogBackdrop> & SlotProps) {
  return (
    <AlertDialogBackdrop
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

function AlertDialogContent({
  className,
  children,
  size = 'default',
  overlayProps,
  render,
  'data-slot': slot = 'alert-dialog-content',
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogContentPrimitive>, 'children'> &
  SlotProps & {
    children?: React.ReactNode
    size?: 'default' | 'sm'
    /** Passed through to the backdrop, so a nested question can force its own. */
    overlayProps?: React.ComponentProps<typeof AlertDialogOverlay> | undefined
  }) {
  if (!useBody()) {
    return null
  }

  return (
    <>
      <AlertDialogOverlay {...overlayProps} />
      <AlertDialogContentPrimitive
        render={slotted('div', slot, render)}
        data-size={size}
        className={cn(ALERT_CONTENT_CLASSNAME, className)}
        {...props}
      >
        <div
          data-slot='alert-dialog-body'
          className={cn('flex min-h-0 flex-1 flex-col gap-[inherit]', OVERLAY_BODY_CLASSNAME)}
        >
          {children}
        </div>
      </AlertDialogContentPrimitive>
    </>
  )
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-dialog-header'
      className={cn(
        'grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-6 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-start sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]',
        className
      )}
      {...props}
    />
  )
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-dialog-footer'
      className={cn(
        'flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
        className
      )}
      {...props}
    />
  )
}

function AlertDialogMedia({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-dialog-media'
      className={cn(
        "mb-2 inline-flex size-16 items-center justify-center rounded-full bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-8",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  render,
  'data-slot': slot = 'alert-dialog-title',
  ...props
}: React.ComponentProps<typeof AlertDialogTitlePrimitive> & SlotProps) {
  return (
    <AlertDialogTitlePrimitive
      render={slotted('h2', slot, render)}
      className={cn(ALERT_TITLE_CLASSNAME, className)}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  render,
  'data-slot': slot = 'alert-dialog-description',
  ...props
}: React.ComponentProps<typeof AlertDialogDescriptionPrimitive> & SlotProps) {
  return (
    <AlertDialogDescriptionPrimitive
      render={slotted('p', slot, render)}
      className={cn(ALERT_DESCRIPTION_CLASSNAME, className)}
      {...props}
    />
  )
}

function AlertDialogAction({ className, ...props }: React.ComponentProps<typeof Button>) {
  return <Button data-slot='alert-dialog-action' className={cn(className)} {...props} />
}

function AlertDialogCancel({
  className,
  variant = 'outline',
  size = 'default',
  render = <Button variant={variant} size={size} />,
  'data-slot': slot = 'alert-dialog-cancel',
  ...props
}: React.ComponentProps<typeof AlertDialogClose> &
  SlotProps &
  Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>) {
  return <AlertDialogClose render={slotted('button', slot, render)} className={cn(className)} {...props} />
}

export {
  ALERT_CONTENT_CLASSNAME,
  ALERT_DESCRIPTION_CLASSNAME,
  ALERT_TITLE_CLASSNAME,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogTitle,
  AlertDialogTrigger
}
