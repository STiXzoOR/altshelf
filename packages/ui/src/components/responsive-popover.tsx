'use client'

import * as React from 'react'
import { PopoverClose as PopoverClosePrimitive, PopoverContent as PopoverContentPrimitive } from '@ui-sdk/react/popover'
import { CloseMark } from '@altshelf/ui/components/dialog'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger
} from '@altshelf/ui/components/popover'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { SHEET_SCRIM_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { SHEET_BODY_CLASSNAME, SHEET_CLASSNAME, SHEET_GRABBER_CLASSNAME } from '@altshelf/ui/lib/sheet'
import { slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * One panel, two shells: a popover beside what opened it, and on a phone a sheet at its foot. Underneath it is one UI SDK
 * popover, told how to present itself, so the caller writes one tree and never branches.
 *
 * It need not have a trigger. A page with a hundred rows has one of these, opened by `open` and pointed at the row's own
 * button by `anchor`.
 */
interface PopoverState {
  isSheet: boolean
  close: () => void
}

const PopoverStateContext = React.createContext<PopoverState | null>(null)

function usePopoverState(): PopoverState {
  const state = React.useContext(PopoverStateContext)

  if (state === null) {
    throw new Error('The parts of a ResponsivePopover must be used inside one.')
  }

  return state
}

interface ResponsivePopoverProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function ResponsivePopover(props: ResponsivePopoverProps) {
  const isSheet = useDeviceClass() === 'phone'
  const [uncontrolled, setUncontrolled] = React.useState(false)

  function onOpenChange(next: boolean): void {
    setUncontrolled(next)
    props.onOpenChange?.(next)
  }

  return (
    <PopoverStateContext.Provider value={{ isSheet, close: () => onOpenChange(false) }}>
      <Popover
        // An open popover keeps the shell it opened in, so a phone turned into something else starts it again.
        key={isSheet ? 'sheet' : 'popover'}
        presentation={isSheet ? 'sheet' : 'popover'}
        open={props.open ?? uncontrolled}
        onOpenChange={(next) => onOpenChange(next)}
      >
        {props.children}
      </Popover>
    </PopoverStateContext.Provider>
  )
}

export function ResponsivePopoverTrigger(props: React.ComponentProps<typeof PopoverTrigger>) {
  return <PopoverTrigger {...props} />
}

/**
 * Closes a popover whose anchor has left the page. UI SDK follows an anchor that moves and closes over one that is
 * hidden, but one that is gone from the document it leaves where it last saw it, pointing at nothing.
 */
function useAnchorGone(anchor: Element | null | undefined, onGone: () => void): void {
  const gone = React.useEffectEvent(onGone)

  React.useEffect(() => {
    if (anchor === null || anchor === undefined) {
      return
    }

    const observer = new MutationObserver(() => {
      if (!anchor.isConnected) {
        observer.disconnect()
        gone()
      }
    })
    observer.observe(anchor.ownerDocument, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [anchor])
}

interface ResponsivePopoverContentProps {
  /** What it points at, where that is not its trigger. The focus goes back to it. A sheet points at nothing. */
  anchor?: Element | null
  side?: React.ComponentProps<typeof PopoverContent>['side']
  align?: React.ComponentProps<typeof PopoverContent>['align']
  /** The word of the sheet's Close. A popover has Escape and the page around it. */
  closeLabel: string
  className?: string
  children: React.ReactNode
}

export function ResponsivePopoverContent(props: ResponsivePopoverContentProps) {
  const state = usePopoverState()
  // Safari gives a pressed button no focus, so where it returns to is said and not remembered.
  const focus = props.anchor instanceof HTMLElement ? { finalFocus: props.anchor } : {}

  if (state.isSheet) {
    return (
      <PopoverSheet {...focus} closeLabel={props.closeLabel} className={props.className}>
        {props.children}
      </PopoverSheet>
    )
  }

  return (
    <AnchoredPopover
      {...focus}
      anchor={props.anchor}
      {...(props.side === undefined ? {} : { side: props.side })}
      {...(props.align === undefined ? {} : { align: props.align })}
      className={props.className}
    >
      {props.children}
    </AnchoredPopover>
  )
}

interface ShellProps extends Pick<React.ComponentProps<typeof PopoverContent>, 'side' | 'align' | 'finalFocus'> {
  className: string | undefined
  children: React.ReactNode
}

interface AnchoredPopoverProps extends ShellProps {
  anchor: Element | null | undefined
}

function AnchoredPopover({ anchor, className, ...props }: AnchoredPopoverProps) {
  useAnchorGone(anchor, usePopoverState().close)

  return (
    <PopoverContent
      {...(anchor === null || anchor === undefined ? {} : { anchor })}
      className={cn('max-h-(--available-height)', className)}
      {...props}
    />
  )
}

interface PopoverSheetProps extends ShellProps {
  closeLabel: string
}

/** The drawer's surface, whose classes it shares. UI SDK moves it, and dims the page behind it with the one scrim. */
function PopoverSheet({ closeLabel, className, children, ...props }: PopoverSheetProps) {
  if (!useBody()) {
    return null
  }

  return (
    <PopoverContentPrimitive
      render={<div data-slot='drawer-popup' />}
      data-side='bottom'
      className={cn(SHEET_CLASSNAME, SHEET_SCRIM_CLASSNAME, className)}
      style={{ '--drawer-content-max-height': 'round(down, 92dvh, 1px)' } as React.CSSProperties}
      {...props}
    >
      <div data-slot='drawer-grabber' aria-hidden='true' className={SHEET_GRABBER_CLASSNAME} />
      <div data-slot='drawer-content' className={cn(SHEET_BODY_CLASSNAME, 'gap-4 p-4')}>
        {children}
      </div>
      <PopoverClosePrimitive aria-label={closeLabel} render={<CloseMark />} />
    </PopoverContentPrimitive>
  )
}

/** The accessible name, from UI SDK's own part: a plain heading in its place names nothing. */
export function ResponsivePopoverTitle({ className, ...props }: React.ComponentProps<typeof PopoverTitle>) {
  const isSheet = usePopoverState().isSheet

  // A sheet's leaves the Close its corner.
  return <PopoverTitle className={cn(isSheet && 'pe-10', className)} {...props} />
}

/** It stands close under the title, out of the gap the other parts keep. */
export function ResponsivePopoverDescription({ className, ...props }: React.ComponentProps<typeof PopoverDescription>) {
  return <PopoverDescription className={cn('-mt-3', className)} {...props} />
}

/** The scrolling middle. */
export function ResponsivePopoverBody({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='responsive-popover-body'
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', className)}
      {...props}
    />
  )
}

export function ResponsivePopoverClose({ render, ...props }: React.ComponentProps<typeof PopoverClosePrimitive>) {
  return <PopoverClosePrimitive render={slotted('button', 'responsive-popover-close', render)} {...props} />
}
