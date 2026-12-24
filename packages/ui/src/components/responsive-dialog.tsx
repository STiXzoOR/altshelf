'use client'

import * as React from 'react'
import {
  DialogBackdrop,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive
} from '@ui-sdk/react/dialog'
import {
  Dialog,
  DialogClose,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@altshelf/ui/components/dialog'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { OVERLAY_CLASSNAME } from '@altshelf/ui/lib/overlay'
import {
  SHEET_BODY_CLASSNAME,
  SHEET_BODY_GIVES_WAY_CLASSNAME,
  SHEET_CLASSNAME,
  SHEET_DESCRIPTION_CLASSNAME,
  SHEET_FOOTER_CLASSNAME,
  SHEET_GRABBER_CLASSNAME,
  SHEET_HEAD_GIVES_WAY_CLASSNAME,
  SHEET_HEADER_CLASSNAME,
  SHEET_TITLE_CLASSNAME
} from '@altshelf/ui/lib/sheet'
import { slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * One modal, two shells: a drawer on a phone, a centred dialog on everything else. Underneath it is one UI SDK dialog,
 * told how to present itself.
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
  /** Whether a responsive shell above this one is open, and so has dimmed the page already. */
  ancestorOpen: boolean
}

const DialogStateContext = React.createContext<DialogState | null>(null)

/**
 * Whether any enclosing responsive shell — plain or alert — is currently open.
 *
 * A nested popup draws no backdrop (`OVERLAY_CLASSNAME`), which is right when one modal genuinely sits inside another
 * and wrong during a swap, where the outgoing shell is still open for the length of its exit animation and the
 * incoming one would appear undimmed. Accumulating the flag lets `Content` tell the two apart.
 */
const AncestorOpenContext = React.createContext(false)

export function useDialogContext(): DialogState {
  const state = React.useContext(DialogStateContext)

  if (state === null) {
    throw new Error('useDialogContext must be used inside a ResponsiveDialog or ResponsiveAlertDialog.')
  }

  return state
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
  const ancestorOpen = React.useContext(AncestorOpenContext)
  const state = { close: () => props.onOpenChange?.(false), isDrawer: props.isDrawer, ancestorOpen }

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
  /** Runs once it stands open, or is gone, after the way there. */
  onOpenChangeComplete?: (open: boolean) => void
  /** Stops the primitive dismissing itself, so a dirty form can route every close through one confirmation. */
  preventOutsideClose?: boolean
  children: React.ReactNode
}

export function ResponsiveDialog(props: ResponsiveDialogProps) {
  const isDrawer = useDeviceClass() === 'phone'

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

  return (
    <DialogStateProvider open={props.open} onOpenChange={props.onOpenChange} isDrawer={isDrawer}>
      <Dialog
        // An open dialog keeps the shell it opened in, so becoming a phone, or no longer one, starts it again in the other.
        key={isDrawer ? 'drawer' : 'dialog'}
        presentation={isDrawer ? 'sheet' : 'dialog'}
        dismissible={props.preventOutsideClose !== true}
        {...(props.open === undefined ? {} : { open: props.open })}
        {...(onOpenChange === undefined ? {} : { onOpenChange })}
        {...(props.onOpenChangeComplete === undefined ? {} : { onOpenChangeComplete: props.onOpenChangeComplete })}
      >
        {props.children}
      </Dialog>
    </DialogStateProvider>
  )
}

export function ResponsiveDialogTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
  const isDrawer = useDialogContext().isDrawer

  return <DialogTrigger data-slot={isDrawer ? 'drawer-trigger' : 'dialog-trigger'} {...props} />
}

interface PhoneSheetProps extends ResponsiveContentProps {
  /** The Close's word, and with it the mark that says a finger can move the sheet. A question has neither. */
  closeLabel?: string
  /** Where the focus goes as it opens. `content` is the surface itself, which calls no on-screen keyboard. */
  initialFocus?: 'content'
  /** Said instead of `dialog`, for a question that must be answered. */
  role?: 'alertdialog'
}

/**
 * The drawer's surface around a dialog that presents as a sheet, for both responsive families.
 *
 * It looks exactly like `DrawerContent`, whose classes it shares. UI SDK moves it and dims the page as it comes, so
 * neither it nor its backdrop has a transition.
 */
export function PhoneSheet(props: PhoneSheetProps) {
  const dialog = useDialogContext()
  const body = useBody()

  if (body === undefined) {
    return null
  }

  return (
    <>
      <DialogBackdrop
        render={<div data-slot='drawer-overlay' />}
        className={cn(OVERLAY_CLASSNAME, 'select-none', !dialog.ancestorOpen && 'data-nested:block')}
      />
      <DialogContentPrimitive
        render={
          props.role === undefined ? (
            <div data-slot='drawer-popup' />
          ) : (
            <div data-slot='drawer-popup' role={props.role} />
          )
        }
        data-side='bottom'
        {...(props.initialFocus === undefined ? {} : { initialFocus: props.initialFocus })}
        className={cn(SHEET_CLASSNAME, props.className)}
        style={{ '--drawer-content-max-height': 'round(down, 92dvh, 1px)' } as React.CSSProperties}
      >
        {props.closeLabel === undefined ? null : (
          <div data-slot='drawer-grabber' aria-hidden='true' className={SHEET_GRABBER_CLASSNAME} />
        )}
        <div data-slot='drawer-content' className={SHEET_BODY_CLASSNAME}>
          {props.children}
        </div>
        {props.closeLabel === undefined ? null : <DialogCloseButton label={props.closeLabel} />}
      </DialogContentPrimitive>
    </>
  )
}

/**
 * The top of a `PhoneSheet`. Like the parts below, it looks as the drawer's own does and is not that one: a page that
 * imports anything from `components/drawer` is sent UI SDK's drawer whole, beside the dialog that is already a sheet.
 */
export function PhoneSheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='drawer-header' className={cn(SHEET_HEADER_CLASSNAME, className)} {...props} />
}

/** The answers at the foot of a `PhoneSheet`. */
export function PhoneSheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='drawer-footer' className={cn(SHEET_FOOTER_CLASSNAME, className)} {...props} />
}

/** The name of a `PhoneSheet`. */
export function PhoneSheetTitle({ className, render, ...props }: React.ComponentProps<typeof DialogTitle>) {
  return (
    <DialogTitlePrimitive
      render={slotted('h2', 'drawer-title', render)}
      className={cn(SHEET_TITLE_CLASSNAME, className)}
      {...props}
    />
  )
}

/** The description of a `PhoneSheet`. */
export function PhoneSheetDescription({ className, render, ...props }: React.ComponentProps<typeof DialogDescription>) {
  return (
    <DialogDescriptionPrimitive
      render={slotted('p', 'drawer-description', render)}
      className={cn(SHEET_DESCRIPTION_CLASSNAME, className)}
      {...props}
    />
  )
}

interface ResponsiveDialogContentProps extends ResponsiveContentProps {
  /** The word of its Close, which every sheet has: a reader who listens has no swipe, no backdrop and no Escape. */
  closeLabel: string
  /**
   * Where the focus goes as a sheet opens. `content` is the surface itself, which calls no on-screen keyboard. A centred
   * dialog does not read it: that one has no way up to wait for.
   */
  initialFocus?: 'content'
}

/**
 * The shell's own popup, and nothing else.
 *
 * No width: a dialog that wants one says so in its own `className` with `sm:max-w-*`, which the sheet's surface undoes
 * on a phone and is therefore safe to write once. The height cap is set as `--drawer-content-max-height`, the
 * variable the sheet's surface already reads, rather than as a `max-h-*` class that would fight it.
 */
export function ResponsiveDialogContent(props: ResponsiveDialogContentProps) {
  const dialog = useDialogContext()

  if (dialog.isDrawer) {
    return <PhoneSheet {...props} />
  }

  return (
    <DialogContent
      closeLabel={props.closeLabel}
      {...(props.className === undefined ? {} : { className: props.className })}
      overlayProps={dialog.ancestorOpen ? undefined : { className: 'data-nested:block' }}
    >
      {props.children}
    </DialogContent>
  )
}

export function ResponsiveDialogHeader(props: React.ComponentProps<'div'>) {
  const isDrawer = useDialogContext().isDrawer
  const Header = isDrawer ? PhoneSheetHeader : DialogHeader

  // Both leave the Close its corner. A drawer's starts at the start, as iOS titles a sheet with a Close beside it.
  return (
    <Header
      {...props}
      className={cn(
        isDrawer ? ['pe-14 group-data-[side=bottom]/drawer-popup:text-start', SHEET_HEAD_GIVES_WAY_CLASSNAME] : 'pe-10',
        props.className
      )}
    />
  )
}

/**
 * The accessible name.
 *
 * This wrapper is not a convenience. A dialog takes its name from UI SDK's own title part, so a plain heading in its
 * place labels nothing at all, and the failure is invisible outside a screen reader.
 */
export function ResponsiveDialogTitle(props: React.ComponentProps<typeof DialogTitle>) {
  const Title = useDialogContext().isDrawer ? PhoneSheetTitle : DialogTitle

  return <Title {...props} />
}

/** The accessible description, for the same reason as the title. */
export function ResponsiveDialogDescription(props: React.ComponentProps<typeof DialogDescription>) {
  const Description = useDialogContext().isDrawer ? PhoneSheetDescription : DialogDescription

  return <Description {...props} />
}

/**
 * The scrolling middle. The drawer's own content already contains the scroll; this only bounds it.
 *
 * The on-screen keyboard makes it shorter after a field has taken the focus, which may then be under its edge. UI SDK
 * scrolls a sheet to the field again and has nothing of the kind for a dialog, so a dialog's body does it here. `nearest`
 * leaves a field that is in sight where it is, whoever brought it there.
 */
export function ResponsiveDialogBody(props: React.ComponentPropsWithoutRef<'div'>) {
  const isDrawer = useDialogContext().isDrawer
  const body = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const element = body.current

    if (element === null || isDrawer) {
      return
    }

    const observer = new ResizeObserver(() => {
      const field = document.activeElement

      if (field !== element && element.contains(field) && element.closest('[data-keyboard]') !== null) {
        field?.scrollIntoView({ block: 'nearest' })
      }
    })
    observer.observe(element)

    return () => observer.disconnect()
  }, [isDrawer])

  return (
    <div
      ref={body}
      data-slot='responsive-dialog-body'
      {...props}
      // The dialog's content pads itself; the drawer's header and footer leave the body's 16 to the body. A dialog scrolls
      // to a field with 16 to spare, as UI SDK does in a sheet.
      className={cn(
        'min-h-0 flex-1 overflow-y-auto overscroll-contain',
        isDrawer ? ['p-4', SHEET_BODY_GIVES_WAY_CLASSNAME] : 'scroll-py-4',
        props.className
      )}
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
  const Footer = isDrawer ? PhoneSheetFooter : DialogFooter

  return <Footer {...props} className={cn(isDrawer && 'flex-col-reverse', props.className)} />
}

export function ResponsiveDialogClose(props: React.ComponentProps<typeof DialogClose>) {
  const isDrawer = useDialogContext().isDrawer

  return <DialogClose data-slot={isDrawer ? 'drawer-close' : 'dialog-close'} {...props} />
}
