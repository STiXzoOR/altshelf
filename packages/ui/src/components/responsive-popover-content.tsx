'use client'

import * as React from 'react'
import { PopoverClose as PopoverClosePrimitive, PopoverContent as PopoverContentPrimitive } from '@ui-sdk/react/popover'
import { CloseMark } from '@altshelf/ui/components/close-mark'
import { PopoverContent, PopoverDescription, PopoverTitle } from '@altshelf/ui/components/popover'
import { IsSheetContext } from '@altshelf/ui/components/responsive-popover'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { SHEET_SCRIM_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { SHEET_BODY_CLASSNAME, SHEET_CLASSNAME, SHEET_GRABBER_CLASSNAME } from '@altshelf/ui/lib/sheet'
import { slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

/** The inside of a `ResponsivePopover`, in whichever shell it opened. */
type ContentProps<Payload> = React.ComponentProps<typeof PopoverContent<Payload>>

interface ResponsivePopoverContentProps<Payload> extends Pick<
  ContentProps<Payload>,
  'side' | 'sideOffset' | 'align' | 'children'
> {
  /** The word of the Close in its corner. */
  closeLabel: string
  /** Where that Close stands, for a head taller than one line. */
  closeClassName?: string
  /** The popover's own. A sheet is as wide as the phone and pads what is in it under its grabber. */
  className?: string
}

export function ResponsivePopoverContent<Payload = unknown>(props: ResponsivePopoverContentProps<Payload>) {
  if (React.useContext(IsSheetContext)) {
    return (
      <PopoverSheet<Payload> closeLabel={props.closeLabel} closeClassName={props.closeClassName}>
        {props.children}
      </PopoverSheet>
    )
  }

  return (
    <PopoverContent<Payload>
      {...(props.side === undefined ? {} : { side: props.side })}
      {...(props.sideOffset === undefined ? {} : { sideOffset: props.sideOffset })}
      {...(props.align === undefined ? {} : { align: props.align })}
      className={cn('max-h-(--available-height)', props.className)}
    >
      {(state) => (
        <>
          {typeof props.children === 'function' ? props.children(state) : props.children}
          <PopoverClosePrimitive
            aria-label={props.closeLabel}
            render={<CloseMark className={cn(props.closeClassName)} />}
          />
        </>
      )}
    </PopoverContent>
  )
}

interface PopoverSheetProps<Payload> extends Pick<ContentProps<Payload>, 'children'> {
  closeLabel: string
  closeClassName: string | undefined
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
      className={cn(SHEET_CLASSNAME, SHEET_SCRIM_CLASSNAME)}
      style={{ '--drawer-content-max-height': 'round(down, 92dvh, 1px)' } as React.CSSProperties}
    >
      {(state) => (
        <>
          <div data-slot='drawer-grabber' aria-hidden='true' className={SHEET_GRABBER_CLASSNAME} />
          <div data-slot='drawer-content' className={cn(SHEET_BODY_CLASSNAME, 'gap-3.5 px-4 pt-6 pb-4')}>
            {typeof props.children === 'function' ? props.children(state) : props.children}
          </div>
          <PopoverClosePrimitive
            aria-label={props.closeLabel}
            render={<CloseMark className={cn(props.closeClassName)} />}
          />
        </>
      )}
    </PopoverContentPrimitive>
  )
}

/** The accessible name, from UI SDK's own part: a plain heading in its place names nothing. */
export function ResponsivePopoverTitle({ className, ...props }: React.ComponentProps<typeof PopoverTitle>) {
  // It leaves the Close its corner.
  return <PopoverTitle className={cn('pe-10', className)} {...props} />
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
