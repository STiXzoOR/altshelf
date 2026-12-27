'use client'

import * as React from 'react'
import { matchesSheet } from '@ui-sdk/core'
import {
  createPopoverController,
  Popover as PopoverPrimitive,
  PopoverTrigger as PopoverTriggerPrimitive
} from '@ui-sdk/react/popover'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'

export { createPopoverController }

/**
 * One panel, two shells: a popover beside what opened it, and on a phone a sheet at its foot. Underneath it is one UI SDK
 * popover, which presents itself as either, so the caller writes one tree and never branches.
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
 *
 * Triggers can also stand inside the popover, with no `controller`, and on a page the server draws they should: one that is
 * outside is a plain button until the popover has mounted, and is then made again.
 *
 * What is inside, `responsive-popover-content.tsx`, is a file of its own so that a page can load it later: a popover that
 * is pressed open without it shows it when it comes, with its focus in it.
 */
export const IsSheetContext = React.createContext(false)

/** For a trigger inside the popover, which needs no `controller` of its own. */
const ControllerContext = React.createContext<ResponsivePopoverProps['controller']>(undefined)

interface ResponsivePopoverProps extends Pick<React.ComponentProps<typeof PopoverPrimitive>, 'controller'> {
  onOpenChange?: (open: boolean) => void
  /** Stays as the server drew it, for one around a page that React has not taken over yet. */
  isAsServed?: boolean
  children: React.ReactNode
}

export function ResponsivePopover(props: ResponsivePopoverProps) {
  const { onOpenChange, isAsServed = false, ...options } = props
  const ownBody = useBody()
  const body = isAsServed ? undefined : ownBody
  const device = useDeviceClass()
  const isPhone = !isAsServed && device === 'phone'
  // An open popover keeps the shell it opened in, to the end of its exit, whatever becomes of the screen meanwhile.
  const [openedAsSheet, setOpenedAsSheet] = React.useState<boolean | null>(null)
  const isSheet = openedAsSheet ?? isPhone

  return (
    <IsSheetContext.Provider value={isSheet}>
      <ControllerContext.Provider value={options.controller}>
        <PopoverPrimitive
          container={body ?? null}
          {...options}
          // UI SDK's `auto` is a touch screen up to 640 wide. What else is a phone here, on its side above all, is told so.
          presentation={isSheet ? 'sheet' : 'auto'}
          onOpenChange={(open) => {
            if (open) {
              // As UI SDK decides it, in the same press.
              setOpenedAsSheet(isSheet || matchesSheet())
            }
            onOpenChange?.(open)
          }}
          onOpenChangeComplete={(open) => (open ? undefined : setOpenedAsSheet(null))}
        />
      </ControllerContext.Provider>
    </IsSheetContext.Provider>
  )
}

/**
 * A button that opens it, inside the popover or, with its `controller`, anywhere. When the one that opened it leaves the
 * page the popover closes: UI SDK would point it at another trigger, and leave a sheet open over the next page.
 */
export function ResponsivePopoverTrigger({
  render,
  'data-slot': slot = 'popover-trigger',
  ...props
}: Omit<React.ComponentProps<typeof PopoverTriggerPrimitive>, 'ref'> & SlotProps) {
  const nearest = React.useContext(ControllerContext)
  const controller = props.controller ?? nearest

  const closeOnLeave = React.useCallback(
    (trigger: HTMLButtonElement) => () => {
      if (trigger.getAttribute('aria-expanded') === 'true') {
        controller?.close()
      }
    },
    [controller]
  )

  return <PopoverTriggerPrimitive ref={closeOnLeave} render={slotted('button', slot, render)} {...props} />
}
