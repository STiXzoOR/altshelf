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
 * which presents itself as either.
 *
 * The caller writes one tree and never branches. That is the point — a version sheet written twice is a version
 * sheet that diverges, and the divergence shows up as a phone-only bug months later.
 *
 * Three things here are easy to get wrong and fail silently, so each has its own note below: the Title and
 * Description must come from these wrappers, a nested shell must force its own backdrop, and the footer must stack
 * in the same order in both shells.
 */

interface Shell {
  isDrawer: boolean
  /** Whether a responsive dialog around this one is open, and so has dimmed the page already. */
  ancestorOpen: boolean
}

const ShellContext = React.createContext<Shell | null>(null)

/**
 * Whether any responsive dialog around this one is open.
 *
 * A nested popup draws no backdrop (`OVERLAY_CLASSNAME`), which is right when one modal genuinely sits inside another
 * and wrong during a swap, where the outgoing one is still open for the length of its exit animation and the incoming
 * one would appear undimmed. Accumulating the flag lets `Content` tell the two apart.
 */
const AncestorOpenContext = React.createContext(false)

function useShell(): Shell {
  const shell = React.useContext(ShellContext)

  if (shell === null) {
    throw new Error('The parts of a ResponsiveDialog must be inside one.')
  }

  return shell
}

interface ResponsiveDialogProps extends Pick<React.ComponentProps<typeof Dialog>, 'onOpenChange'> {
  open?: boolean
  /** Runs once it stands open, or is gone, after the way there. */
  onOpenChangeComplete?: (open: boolean) => void
  children: React.ReactNode
}

/**
 * UI SDK decides between a sheet and a dialog each time it opens, and keeps to it until it has closed. Its `auto` is a
 * touch screen up to 640 wide; what else is a phone here, on its side above all, is told to be a sheet.
 *
 * It says which it is to the content alone. The backdrop and the parts have it from here, held for as long.
 */
export function ResponsiveDialog(props: ResponsiveDialogProps) {
  const isPhone = useDeviceClass() === 'phone'
  const body = useBody()
  const ancestorOpen = React.useContext(AncestorOpenContext)
  // Not in the render that hydrates, which does not know the screen yet and shows nothing.
  const isOpen = props.open === undefined ? undefined : props.open && body !== undefined
  const [heldAsDrawer, setHeldAsDrawer] = React.useState<boolean | null>(null)
  const isDrawer = heldAsDrawer ?? isPhone

  if (isOpen === true && heldAsDrawer === null) {
    setHeldAsDrawer(isPhone)
  }

  return (
    <ShellContext.Provider value={{ isDrawer, ancestorOpen }}>
      <AncestorOpenContext.Provider value={ancestorOpen || props.open === true}>
        <Dialog
          presentation={isDrawer ? 'sheet' : 'auto'}
          {...(isOpen === undefined ? {} : { open: isOpen })}
          onOpenChange={(open, details) => {
            if (open && isOpen === undefined) {
              setHeldAsDrawer(isDrawer)
            }
            props.onOpenChange?.(open, details)
          }}
          onOpenChangeComplete={(open) => {
            if (!open) {
              setHeldAsDrawer(null)
            }
            props.onOpenChangeComplete?.(open)
          }}
        >
          {props.children}
        </Dialog>
      </AncestorOpenContext.Provider>
    </ShellContext.Provider>
  )
}

export function ResponsiveDialogTrigger(props: React.ComponentProps<typeof DialogTrigger>) {
  const isDrawer = useShell().isDrawer

  return <DialogTrigger data-slot={isDrawer ? 'drawer-trigger' : 'dialog-trigger'} {...props} />
}

interface ResponsiveDialogContentProps {
  className?: string
  children: React.ReactNode
  /** The word of its Close, which every sheet has: a reader who listens has no swipe, no backdrop and no Escape. */
  closeLabel: string
  /**
   * Where the focus goes as a sheet opens. `content` is the surface itself, which calls no on-screen keyboard. A centred
   * dialog does not read it: that one has no way up to wait for.
   */
  initialFocus?: 'content'
}

/**
 * The surface of a dialog that presents as a sheet. UI SDK moves it and dims the page as it comes, so neither it nor its
 * backdrop has a transition.
 */
function PhoneSheet(props: ResponsiveDialogContentProps) {
  const dialog = useShell()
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
        render={<div data-slot='drawer-popup' />}
        data-side='bottom'
        {...(props.initialFocus === undefined ? {} : { initialFocus: props.initialFocus })}
        className={cn(SHEET_CLASSNAME, props.className)}
        style={{ '--drawer-content-max-height': 'round(down, 92dvh, 1px)' } as React.CSSProperties}
      >
        <div data-slot='drawer-grabber' aria-hidden='true' className={SHEET_GRABBER_CLASSNAME} />
        <div data-slot='drawer-content' className={SHEET_BODY_CLASSNAME}>
          {props.children}
        </div>
        <DialogCloseButton label={props.closeLabel} />
      </DialogContentPrimitive>
    </>
  )
}

/**
 * The top of a `PhoneSheet`. The parts here are ours and not UI SDK's drawer: a page that imports anything from that is
 * sent the whole of it, beside the dialog that is already a sheet.
 */
function PhoneSheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='drawer-header' className={cn(SHEET_HEADER_CLASSNAME, className)} {...props} />
}

/** The answers at the foot of a `PhoneSheet`. */
function PhoneSheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot='drawer-footer' className={cn(SHEET_FOOTER_CLASSNAME, className)} {...props} />
}

/** The name of a `PhoneSheet`. */
function PhoneSheetTitle({ className, render, ...props }: React.ComponentProps<typeof DialogTitle>) {
  return (
    <DialogTitlePrimitive
      render={slotted('h2', 'drawer-title', render)}
      className={cn(SHEET_TITLE_CLASSNAME, className)}
      {...props}
    />
  )
}

/** The description of a `PhoneSheet`. */
function PhoneSheetDescription({ className, render, ...props }: React.ComponentProps<typeof DialogDescription>) {
  return (
    <DialogDescriptionPrimitive
      render={slotted('p', 'drawer-description', render)}
      className={cn(SHEET_DESCRIPTION_CLASSNAME, className)}
      {...props}
    />
  )
}

/**
 * The shell's own popup, and nothing else.
 *
 * No width: a dialog that wants one says so in its own `className` with `sm:max-w-*`, which the sheet's surface undoes
 * on a phone and is therefore safe to write once. The height cap is set as `--drawer-content-max-height`, the
 * variable the sheet's surface already reads, rather than as a `max-h-*` class that would fight it.
 */
export function ResponsiveDialogContent(props: ResponsiveDialogContentProps) {
  const dialog = useShell()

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
  const isDrawer = useShell().isDrawer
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
  const Title = useShell().isDrawer ? PhoneSheetTitle : DialogTitle

  return <Title {...props} />
}

/** The accessible description, for the same reason as the title. */
export function ResponsiveDialogDescription(props: React.ComponentProps<typeof DialogDescription>) {
  const Description = useShell().isDrawer ? PhoneSheetDescription : DialogDescription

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
  const isDrawer = useShell().isDrawer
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
  const isDrawer = useShell().isDrawer
  const Footer = isDrawer ? PhoneSheetFooter : DialogFooter

  return <Footer {...props} className={cn(isDrawer && 'flex-col-reverse', props.className)} />
}

export function ResponsiveDialogClose(props: React.ComponentProps<typeof DialogClose>) {
  const isDrawer = useShell().isDrawer

  return <DialogClose data-slot={isDrawer ? 'drawer-close' : 'dialog-close'} {...props} />
}
