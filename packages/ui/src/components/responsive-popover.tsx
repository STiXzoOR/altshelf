'use client'

import * as React from 'react'
import {
  createPopoverController,
  PopoverClose as PopoverClosePrimitive,
  PopoverContent as PopoverContentPrimitive
} from '@ui-sdk/react/popover'
import { CloseMark } from '@altshelf/ui/components/close-mark'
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

export { createPopoverController }

/**
 * One panel, two shells: a popover beside what opened it, and on a phone a sheet at its foot. Underneath it is one UI SDK
 * popover, told how to present itself, so the caller writes one tree and never branches.
 *
 * A page with a hundred rows has one of these. Its rows are triggers that share a `controller`, each with a `payload`, and
 * the content is written from the payload:
 *
 *     const [get] = useState(() => createPopoverController<GetTarget>())
 *
 *     <ResponsivePopoverTrigger controller={get} payload={target}>Get</ResponsivePopoverTrigger>
 *
 *     <ResponsivePopover controller={get}>
 *       <ResponsivePopoverContent<GetTarget> closeLabel={closeLabel}>
 *         {({ payload }) => <ResponsivePopoverTitle>…</ResponsivePopoverTitle>}
 *       </ResponsivePopoverContent>
 *     </ResponsivePopover>
 *
 * UI SDK then closes it when the same button is pressed again, moves it when another is, says on each button whether it
 * is the open one, and keeps the payload to the end of the exit. What is left to the caller:
 *
 * - Give the content a `ResponsivePopoverTitle` in every state, loading and failed included: it is the dialog's name.
 * - Open on the press and load inside. Opening from code after a request, with `controller.open({ anchor })`, has none of
 *   the above: it opens beside a row that has gone, and calls the first button on the page the open one.
 * - Where a press opens nothing, as a Get that goes straight to its store, render a plain button and no trigger.
 */
const IsSheetContext = React.createContext(false)

interface ResponsivePopoverProps extends Pick<React.ComponentProps<typeof Popover>, 'controller'> {
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function ResponsivePopover(props: ResponsivePopoverProps) {
  const { onOpenChange, ...options } = props
  const isPhone = useDeviceClass() === 'phone'
  // An open popover keeps the shell it opened in, to the end of its exit, whatever becomes of the screen meanwhile.
  const [openedAsSheet, setOpenedAsSheet] = React.useState<boolean | null>(null)
  const isSheet = openedAsSheet ?? isPhone

  return (
    <IsSheetContext.Provider value={isSheet}>
      <Popover
        {...options}
        presentation={isSheet ? 'sheet' : 'popover'}
        onOpenChange={(open) => {
          if (open) {
            setOpenedAsSheet(isSheet)
          }
          onOpenChange?.(open)
        }}
        onOpenChangeComplete={(open) => (open ? undefined : setOpenedAsSheet(null))}
      />
    </IsSheetContext.Provider>
  )
}

/**
 * A button that opens it, inside the popover or, with its `controller`, anywhere. When the one that opened it leaves the
 * page the popover closes: UI SDK would point it at another trigger, and leave a sheet open over the next page.
 */
export function ResponsivePopoverTrigger(props: Omit<React.ComponentProps<typeof PopoverTrigger>, 'ref'>) {
  const controller = props.controller

  const closeOnLeave = React.useCallback(
    (trigger: HTMLButtonElement) => () => {
      if (trigger.getAttribute('aria-expanded') === 'true') {
        controller?.close()
      }
    },
    [controller]
  )

  return <PopoverTrigger ref={closeOnLeave} {...props} />
}

type ContentProps<Payload> = React.ComponentProps<typeof PopoverContent<Payload>>

interface ResponsivePopoverContentProps<Payload> extends Pick<ContentProps<Payload>, 'side' | 'align' | 'children'> {
  /** The word of the sheet's Close. A popover has Escape and the page around it. */
  closeLabel: string
  className?: string
}

export function ResponsivePopoverContent<Payload = unknown>(props: ResponsivePopoverContentProps<Payload>) {
  if (React.useContext(IsSheetContext)) {
    return (
      <PopoverSheet<Payload> closeLabel={props.closeLabel} className={props.className}>
        {props.children}
      </PopoverSheet>
    )
  }

  return (
    <PopoverContent<Payload>
      {...(props.side === undefined ? {} : { side: props.side })}
      {...(props.align === undefined ? {} : { align: props.align })}
      className={cn('max-h-(--available-height)', props.className)}
    >
      {props.children}
    </PopoverContent>
  )
}

interface PopoverSheetProps<Payload> extends Pick<ContentProps<Payload>, 'children'> {
  closeLabel: string
  className: string | undefined
}

/** The drawer's surface, whose classes it shares. UI SDK moves it, and dims the page behind it with the one scrim. */
function PopoverSheet<Payload>(props: PopoverSheetProps<Payload>) {
  if (!useBody()) {
    return null
  }

  return (
    <PopoverContentPrimitive<Payload>
      render={<div data-slot='drawer-popup' />}
      data-side='bottom'
      className={cn(SHEET_CLASSNAME, SHEET_SCRIM_CLASSNAME, props.className)}
      style={{ '--drawer-content-max-height': 'round(down, 92dvh, 1px)' } as React.CSSProperties}
    >
      {(state) => (
        <>
          <div data-slot='drawer-grabber' aria-hidden='true' className={SHEET_GRABBER_CLASSNAME} />
          <div data-slot='drawer-content' className={cn(SHEET_BODY_CLASSNAME, 'gap-4 p-4')}>
            {typeof props.children === 'function' ? props.children(state) : props.children}
          </div>
          <PopoverClosePrimitive aria-label={props.closeLabel} render={<CloseMark />} />
        </>
      )}
    </PopoverContentPrimitive>
  )
}

/** The accessible name, from UI SDK's own part: a plain heading in its place names nothing. */
export function ResponsivePopoverTitle({ className, ...props }: React.ComponentProps<typeof PopoverTitle>) {
  const isSheet = React.useContext(IsSheetContext)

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
