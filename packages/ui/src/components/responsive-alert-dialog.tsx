'use client'

import * as React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@altshelf/ui/components/alert-dialog'
import { Button } from '@altshelf/ui/components/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@altshelf/ui/components/drawer'
import {
  DialogStateProvider,
  type ResponsiveContentProps,
  useAncestorOpen,
  useDialogContext
} from '@altshelf/ui/components/responsive-dialog'
import { useIsMobile } from '@altshelf/ui/hooks/use-mobile'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * The same two shells as `responsive-dialog`, for a question that must be answered.
 *
 * It shares that module's contexts rather than declaring its own, which is what lets the shell stack accumulate
 * across a mixed nesting — a confirmation raised from inside a settings sheet is still a nested shell, and its
 * backdrop has to know.
 *
 * An alert never dismisses itself. Base UI already refuses Escape and outside presses for `AlertDialog`; the
 * drawer branch is told the same thing explicitly, because a swipe would otherwise dismiss on a phone the question
 * a desktop insists on answering.
 */

interface ResponsiveAlertDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function ResponsiveAlertDialog(props: ResponsiveAlertDialogProps) {
  const isDrawer = useIsMobile()

  const shell = isDrawer ? (
    <Drawer open={props.open} onOpenChange={props.onOpenChange} disablePointerDismissal>
      {props.children}
    </Drawer>
  ) : (
    <AlertDialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.children}
    </AlertDialog>
  )

  return (
    <DialogStateProvider open={props.open} onOpenChange={props.onOpenChange} isDrawer={isDrawer}>
      {shell}
    </DialogStateProvider>
  )
}

export function ResponsiveAlertDialogTrigger(props: React.ComponentProps<'button'>) {
  const Trigger = useDialogContext().isDrawer ? DrawerTrigger : AlertDialogTrigger

  return <Trigger {...props} />
}

export function ResponsiveAlertDialogContent(props: ResponsiveContentProps) {
  const dialog = useDialogContext()
  const ancestorOpen = useAncestorOpen()

  if (dialog.isDrawer) {
    return (
      <DrawerContent
        // The drawer primitive announces itself as a plain dialog. A question that must be answered is an
        // `alertdialog` in both shells, or a phone reader is told less than a desktop one about the same modal.
        role='alertdialog'
        className={cn('duration-400 ease-(--ease-sheet)', props.className)}
        overlayProps={{ forceRender: !ancestorOpen }}
        style={{ '--drawer-content-max-height': '92dvh' } as React.CSSProperties}
      >
        {props.children}
      </DrawerContent>
    )
  }

  return (
    <AlertDialogContent className={props.className} overlayProps={{ forceRender: !ancestorOpen }}>
      {props.children}
    </AlertDialogContent>
  )
}

export function ResponsiveAlertDialogHeader(props: React.ComponentProps<'div'>) {
  const Header = useDialogContext().isDrawer ? DrawerHeader : AlertDialogHeader

  return <Header {...props} />
}

/** The question. It must come from here for the same reason the dialog's title does — each root labels its own. */
export function ResponsiveAlertDialogTitle(props: React.ComponentProps<'h2'>) {
  const Title = useDialogContext().isDrawer ? DrawerTitle : AlertDialogTitle

  return <Title {...props} />
}

export function ResponsiveAlertDialogDescription(props: React.ComponentProps<'p'>) {
  const Description = useDialogContext().isDrawer ? DrawerDescription : AlertDialogDescription

  return <Description {...props} />
}

export function ResponsiveAlertDialogFooter(props: React.ComponentProps<'div'>) {
  const isDrawer = useDialogContext().isDrawer
  const Footer = isDrawer ? DrawerFooter : AlertDialogFooter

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

/** The answer that does not, which always closes. */
export function ResponsiveAlertDialogCancel(props: React.ComponentProps<typeof AlertDialogCancel>) {
  const isDrawer = useDialogContext().isDrawer

  if (isDrawer) {
    return (
      <DrawerClose
        data-slot='responsive-alert-dialog-cancel'
        className={props.className}
        render={<Button variant={props.variant ?? 'outline'} size={props.size} />}
      >
        {props.children}
      </DrawerClose>
    )
  }

  return <AlertDialogCancel {...props} />
}
