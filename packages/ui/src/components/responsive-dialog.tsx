'use client'

import * as React from 'react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@altshelf/ui/components/dialog'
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
import { useIsMobile } from '@altshelf/ui/hooks/use-mobile'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * One modal, two shells: a centred dialog from 640 px, a drawer below it.
 *
 * The caller writes one tree and never branches. That is the point — a version sheet written twice is a version
 * sheet that diverges, and the divergence shows up as a phone-only bug months later.
 *
 * Three things here are easy to get wrong and fail silently, so each has its own note below: the Title and
 * Description must come from these wrappers, a nested shell must force its own backdrop, and the footer must stack
 * in the same order in both shells.
 */

interface DialogState {
  /** Closes the modal from a descendant that does not know, and should not know, which shell it is in. */
  close: () => void
  isDrawer: boolean
}

const DialogStateContext = React.createContext<DialogState | null>(null)

/**
 * Whether any enclosing responsive shell — plain or alert — is currently open.
 *
 * Base UI suppresses a nested popup's backdrop structurally, which is right when one modal genuinely sits inside
 * another and wrong during a swap, where the outgoing shell is still open for the length of its exit animation and
 * the incoming one would appear undimmed. Accumulating the flag lets `Content` tell the two apart.
 */
const AncestorOpenContext = React.createContext(false)

export function useDialogContext(): DialogState {
  const state = React.useContext(DialogStateContext)

  if (state === null) {
    throw new Error('useDialogContext must be used inside a ResponsiveDialog or ResponsiveAlertDialog.')
  }

  return state
}

/** The accumulated open state, for `ResponsiveAlertDialog` to share. */
export function useAncestorOpen(): boolean {
  return React.useContext(AncestorOpenContext)
}

/**
 * Wraps both branches so the tree below is identical whichever shell rendered.
 *
 * `preventOutsideClose` is how a dirty form keeps one confirmation rather than three: the primitive stops
 * dismissing on Escape, on a backdrop click and on a swipe, and every route out goes through the caller's own
 * handler instead.
 */
interface DialogStateProviderProps {
  open: boolean | undefined
  onOpenChange: ((open: boolean) => void) | undefined
  isDrawer: boolean
  children: React.ReactNode
}

export function DialogStateProvider(props: DialogStateProviderProps) {
  const ancestorOpen = useAncestorOpen()
  const state = { close: () => props.onOpenChange?.(false), isDrawer: props.isDrawer }

  return (
    <DialogStateContext.Provider value={state}>
      <AncestorOpenContext.Provider value={ancestorOpen || props.open === true}>
        {props.children}
      </AncestorOpenContext.Provider>
    </DialogStateContext.Provider>
  )
}

/** What either shell's content accepts: its own classes, and the tree inside. Nothing about the shell. */
export interface ResponsiveContentProps {
  className?: string
  children: React.ReactNode
}

interface ResponsiveDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Stops the primitive dismissing itself, so a dirty form can route every close through one confirmation. */
  preventOutsideClose?: boolean
  children: React.ReactNode
}

export function ResponsiveDialog(props: ResponsiveDialogProps) {
  const isDrawer = useIsMobile()

  /**
   * Under `preventOutsideClose` every close the primitive proposes is dropped — Escape, a backdrop press, a swipe
   * — and only `close()` from `useDialogContext` gets through, because that is the one route the caller can put a
   * confirmation in front of. Opening is never blocked.
   */
  const onOpenChange =
    props.preventOutsideClose === true
      ? (open: boolean) => {
          if (open) {
            props.onOpenChange?.(true)
          }
        }
      : props.onOpenChange

  const shell = isDrawer ? (
    <Drawer open={props.open} onOpenChange={onOpenChange} disablePointerDismissal={props.preventOutsideClose === true}>
      {props.children}
    </Drawer>
  ) : (
    <Dialog open={props.open} onOpenChange={onOpenChange} disablePointerDismissal={props.preventOutsideClose === true}>
      {props.children}
    </Dialog>
  )

  return (
    <DialogStateProvider open={props.open} onOpenChange={props.onOpenChange} isDrawer={isDrawer}>
      {shell}
    </DialogStateProvider>
  )
}

export function ResponsiveDialogTrigger(props: React.ComponentProps<'button'>) {
  const Trigger = useDialogContext().isDrawer ? DrawerTrigger : DialogTrigger

  return <Trigger {...props} />
}

/**
 * The shell's own popup, and nothing else.
 *
 * No width: a dialog that wants one says so in its own `className` with `sm:max-w-*`, which is inert in the
 * drawer's range and therefore safe to write once. The height cap is set as `--drawer-content-max-height`, the
 * variable the drawer primitive already reads, rather than as a `max-h-*` class that would fight it.
 */
export function ResponsiveDialogContent(props: ResponsiveContentProps) {
  const dialog = useDialogContext()
  const ancestorOpen = useAncestorOpen()

  if (dialog.isDrawer) {
    return (
      <DrawerContent
        className={cn('duration-400 ease-out', props.className)}
        overlayProps={{ forceRender: !ancestorOpen }}
        style={{ '--drawer-content-max-height': '92dvh' } as React.CSSProperties}
      >
        {props.children}
      </DrawerContent>
    )
  }

  return (
    <DialogContent className={props.className} overlayProps={{ forceRender: !ancestorOpen }}>
      {props.children}
    </DialogContent>
  )
}

export function ResponsiveDialogHeader(props: React.ComponentProps<'div'>) {
  const Header = useDialogContext().isDrawer ? DrawerHeader : DialogHeader

  return <Header {...props} />
}

/**
 * The accessible name, from whichever primitive is actually rendering.
 *
 * This wrapper is not a convenience. Each primitive registers its title with its own root, so a Base UI
 * `Dialog.Title` written inside a Drawer labels nothing at all — the dialog ends up nameless and the failure is
 * invisible outside a screen reader.
 */
export function ResponsiveDialogTitle(props: React.ComponentProps<'h2'>) {
  const Title = useDialogContext().isDrawer ? DrawerTitle : DialogTitle

  return <Title {...props} />
}

/** The accessible description, for the same reason as the title. */
export function ResponsiveDialogDescription(props: React.ComponentProps<'p'>) {
  const Description = useDialogContext().isDrawer ? DrawerDescription : DialogDescription

  return <Description {...props} />
}

/** The scrolling middle. The drawer's own content already contains the scroll; this only bounds it. */
export function ResponsiveDialogBody(props: React.ComponentProps<'div'>) {
  const isDrawer = useDialogContext().isDrawer

  return (
    <div
      data-slot='responsive-dialog-body'
      {...props}
      // The dialog's content pads itself; the drawer's header and footer leave the body's 16 to the body.
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', isDrawer && 'p-4', props.className)}
    />
  )
}

/**
 * The actions.
 *
 * `flex-col-reverse` on the drawer is what keeps the destructive answer in the same place in both shells: the
 * dialog lays its buttons out in a row with the primary action last, and a phone stacks them with the primary
 * action on top. Written in source order, the caller gets that for free.
 */
export function ResponsiveDialogFooter(props: React.ComponentProps<'div'>) {
  const isDrawer = useDialogContext().isDrawer
  const Footer = isDrawer ? DrawerFooter : DialogFooter

  return <Footer {...props} className={cn(isDrawer && 'flex-col-reverse', props.className)} />
}

export function ResponsiveDialogClose(props: React.ComponentProps<'button'>) {
  const Close = useDialogContext().isDrawer ? DrawerClose : DialogClose

  return <Close {...props} />
}
