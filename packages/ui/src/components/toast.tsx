'use client'

import * as React from 'react'
import {
  Toast as ToastPrimitive,
  toast,
  ToastAction as ToastActionPrimitive,
  ToastClose as ToastClosePrimitive,
  ToastDescription as ToastDescriptionPrimitive,
  ToastRegion,
  ToastTitle as ToastTitlePrimitive
} from '@ui-sdk/react/toast'
import { CloseMark } from '@altshelf/ui/components/close-mark'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { OVERLAY_BODY_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * The capsule. It slides in from the screen's top edge and follows a finger back to it, whole: what fades is the
 * `ToastContent` in it, because an opacity on glass puts its frost out.
 */
function Toast({
  className,
  render,
  'data-slot': slot = 'toast',
  ...props
}: React.ComponentProps<typeof ToastPrimitive> & SlotProps) {
  return (
    <ToastPrimitive
      render={slotted('li', slot, render)}
      className={cn(
        'pointer-events-auto max-w-full translate-y-(--toast-swipe-y) rounded-3xl text-sm text-popover-foreground outline-none material-glass-thick focus-visible:ring-3 focus-visible:ring-ring/30',
        'transition-[translate] duration-300 ease-out data-ending-style:translate-y-[calc(-100%-var(--spacing)*16)] data-starting-style:translate-y-[calc(-100%-var(--spacing)*16)] data-swiping:transition-none motion-reduce:transition-none',
        className
      )}
      {...props}
    />
  )
}

function ToastContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='toast-content'
      className={cn(
        'flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-1.5 has-data-[slot=toast-close]:pe-12',
        OVERLAY_BODY_CLASSNAME,
        className
      )}
      {...props}
    />
  )
}

function ToastTitle({
  className,
  render,
  'data-slot': slot = 'toast-title',
  ...props
}: React.ComponentProps<typeof ToastTitlePrimitive> & SlotProps) {
  return (
    <ToastTitlePrimitive render={slotted('div', slot, render)} className={cn('font-semibold', className)} {...props} />
  )
}

function ToastDescription({
  className,
  render,
  'data-slot': slot = 'toast-description',
  ...props
}: React.ComponentProps<typeof ToastDescriptionPrimitive> & SlotProps) {
  return (
    <ToastDescriptionPrimitive
      render={slotted('div', slot, render)}
      className={cn('text-muted-foreground', className)}
      {...props}
    />
  )
}

/** A plain fill, never a second pane, with its words in the label colour. A link when the action has an `href`. */
function ToastAction({ className, ...props }: React.ComponentProps<typeof ToastActionPrimitive>) {
  return (
    <ToastActionPrimitive
      className={cn(
        "relative inline-flex h-8 items-center rounded-full bg-foreground/10 px-3 font-semibold outline-none after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] hover:bg-foreground/15 focus-visible:ring-3 focus-visible:ring-ring/30",
        className
      )}
      {...props}
    />
  )
}

function ToastClose({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToastClosePrimitive>, 'children' | 'render'> & { label: string }) {
  return (
    <ToastClosePrimitive
      aria-label={label}
      render={<CloseMark data-slot='toast-close' className={cn('end-1.5 top-1.5', className)} />}
      {...props}
    />
  )
}

/**
 * Where every toast shows: the top of the screen, in the browser's top layer, so over a modal sheet as well, and
 * under a phone's product bar. Mounted once, near the end of the page; `toast()` then works from anywhere.
 *
 * It is an open popover from the start, and Safari on an iPhone paints a flat strip behind the clock and behind its
 * address bar for as long as one is displayed. So it is not displayed until it holds a toast. What reads a toast out is
 * UI SDK's own live region, elsewhere in the page and there from the start.
 *
 * A toast that goes by itself has no Close. One that stays, or offers something to do, has.
 */
function ToastProvider({
  label,
  closeLabel
}: {
  /** The region's name, for a reader who listens. */
  label: string
  closeLabel: string
}) {
  const body = useBody()

  if (!body) {
    return null
  }

  return (
    <ToastRegion
      container={body}
      side='top'
      align='center'
      expanded
      aria-label={label}
      // It says "Loading" of an action that takes its time, in English. No toast here has one.
      pendingAnnouncement=''
      className='pointer-events-none toast-corner not-has-data-[slot=toast]:hidden w-max max-w-[calc(100vw-var(--spacing)*4)] [&>ol]:flex [&>ol]:flex-col [&>ol]:items-center [&>ol]:gap-2'
    >
      {(item) => (
        <Toast>
          <ToastContent>
            <div className='min-w-0'>
              <ToastTitle />
              <ToastDescription />
            </div>
            <ToastAction />
            {item.dismissible !== false && (item.duration === Infinity || item.action !== undefined) && (
              <ToastClose label={closeLabel} />
            )}
          </ToastContent>
        </Toast>
      )}
    </ToastRegion>
  )
}

export { Toast, toast, ToastAction, ToastClose, ToastContent, ToastDescription, ToastProvider, ToastTitle }
