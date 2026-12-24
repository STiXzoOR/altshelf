'use client'

import * as React from 'react'
import {
  ALERT_CONTENT_CLASSNAME,
  ALERT_DESCRIPTION_CLASSNAME,
  ALERT_TITLE_CLASSNAME,
  AlertDialogAction,
  AlertDialogFooter,
  AlertDialogHeader
} from '@altshelf/ui/components/alert-dialog'
import { Button } from '@altshelf/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from '@altshelf/ui/components/dialog'
import {
  DialogStateProvider,
  PhoneSheet,
  PhoneSheetDescription,
  PhoneSheetFooter,
  PhoneSheetHeader,
  PhoneSheetTitle,
  type ResponsiveContentProps,
  useDialogContext
} from '@altshelf/ui/components/responsive-dialog'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * The same two shells as `responsive-dialog`, for a question that must be answered.
 *
 * It shares that module's contexts rather than declaring its own, which is what lets the shell stack accumulate
 * across a mixed nesting — a confirmation raised from inside a settings sheet is still a nested shell, and its
 * backdrop has to know.
 *
 * A press outside and a swipe are refused, because either can happen by accident. Escape is the keyboard's Cancel, as
 * in `AlertDialog`. UI SDK's alert dialog has no `presentation`, so this is its dialog, told what to refuse and
 * announced as the `alertdialog` it is.
 */

type OnOpenChange = NonNullable<React.ComponentProps<typeof Dialog>['onOpenChange']>

interface ResponsiveAlertDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function ResponsiveAlertDialog(props: ResponsiveAlertDialogProps) {
  const isDrawer = useDeviceClass() === 'phone'

  const onOpenChange: OnOpenChange = (open, details) => {
    if (details.reason === 'swipe') {
      details.cancel()
      return
    }

    props.onOpenChange?.(open)
  }

  return (
    <DialogStateProvider open={props.open} onOpenChange={props.onOpenChange} isDrawer={isDrawer}>
      <Dialog
        // An open dialog keeps the shell it opened in, so becoming a phone, or no longer one, starts it again in the other.
        key={isDrawer ? 'drawer' : 'dialog'}
        presentation={isDrawer ? 'sheet' : 'dialog'}
        closeOnOutsidePress={false}
        onOpenChange={onOpenChange}
        {...(props.open === undefined ? {} : { open: props.open })}
      >
        {props.children}
      </Dialog>
    </DialogStateProvider>
  )
}

export function ResponsiveAlertDialogTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
  const isDrawer = useDialogContext().isDrawer

  return <DialogTrigger data-slot={isDrawer ? 'drawer-trigger' : 'alert-dialog-trigger'} {...props} />
}

export function ResponsiveAlertDialogContent(props: ResponsiveContentProps) {
  const dialog = useDialogContext()

  if (dialog.isDrawer) {
    return <PhoneSheet role='alertdialog' {...props} />
  }

  return (
    <DialogContent
      data-slot='alert-dialog-content'
      data-size='default'
      showCloseButton={false}
      render={<div role='alertdialog' />}
      className={cn(ALERT_CONTENT_CLASSNAME, props.className)}
      overlayProps={{
        'data-slot': 'alert-dialog-overlay',
        ...(dialog.ancestorOpen ? {} : { className: 'data-nested:block' })
      }}
    >
      {props.children}
    </DialogContent>
  )
}

export function ResponsiveAlertDialogHeader(props: React.ComponentProps<'div'>) {
  const Header = useDialogContext().isDrawer ? PhoneSheetHeader : AlertDialogHeader

  return <Header {...props} />
}

/** The question. It must come from here for the same reason the dialog's title does: a plain heading names nothing. */
export function ResponsiveAlertDialogTitle({ className, ...props }: React.ComponentProps<typeof DialogTitle>) {
  if (useDialogContext().isDrawer) {
    return <PhoneSheetTitle className={cn(className)} {...props} />
  }

  return <DialogTitle data-slot='alert-dialog-title' className={cn(ALERT_TITLE_CLASSNAME, className)} {...props} />
}

export function ResponsiveAlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  if (useDialogContext().isDrawer) {
    return <PhoneSheetDescription className={cn(className)} {...props} />
  }

  return (
    <DialogDescription
      data-slot='alert-dialog-description'
      className={cn(ALERT_DESCRIPTION_CLASSNAME, className)}
      {...props}
    />
  )
}

export function ResponsiveAlertDialogFooter(props: React.ComponentProps<'div'>) {
  const isDrawer = useDialogContext().isDrawer
  const Footer = isDrawer ? PhoneSheetFooter : AlertDialogFooter

  return <Footer {...props} className={cn(isDrawer && 'flex-col-reverse', props.className)} />
}

/**
 * The answer that goes ahead.
 *
 * It is a plain button in both shells, deliberately: the registry's `AlertDialogAction` does not close the dialog
 * either. Whether the question is finished is the caller's to decide, because an action that has to reach the
 * network wants the modal to stay put while it does.
 */
export function ResponsiveAlertDialogAction(props: React.ComponentProps<typeof Button>) {
  return <AlertDialogAction {...props} />
}

interface ResponsiveAlertDialogCancelProps extends Omit<React.ComponentProps<typeof DialogClose>, 'render'> {
  variant?: React.ComponentProps<typeof Button>['variant']
  size?: React.ComponentProps<typeof Button>['size']
}

/** The answer that does not, which always closes. */
export function ResponsiveAlertDialogCancel({
  variant = 'outline',
  size = 'default',
  ...props
}: ResponsiveAlertDialogCancelProps) {
  const isDrawer = useDialogContext().isDrawer

  return (
    <DialogClose
      data-slot={isDrawer ? 'responsive-alert-dialog-cancel' : 'alert-dialog-cancel'}
      render={<Button variant={variant} size={size} />}
      {...props}
    />
  )
}
