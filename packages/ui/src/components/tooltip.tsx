'use client'

import * as React from 'react'
import {
  Tooltip as TooltipPrimitive,
  TooltipArrow,
  TooltipContent as TooltipContentPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive
} from '@ui-sdk/react/tooltip'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

const TooltipDelayContext = React.createContext<number | undefined>(undefined)

/** UI SDK has no provider: tooltips already share their warm-up. This one carries the delay, which each reads. */
function TooltipProvider({ delay = 0, children }: { delay?: number; children?: React.ReactNode }) {
  return <TooltipDelayContext.Provider value={delay}>{children}</TooltipDelayContext.Provider>
}

function Tooltip({ delay, ...props }: React.ComponentProps<typeof TooltipPrimitive>) {
  const shared = React.useContext(TooltipDelayContext)
  const wait = delay ?? shared

  return <TooltipPrimitive {...props} {...(wait === undefined ? {} : { delay: wait })} />
}

function TooltipTrigger({
  render,
  'data-slot': slot = 'tooltip-trigger',
  ...props
}: React.ComponentProps<typeof TooltipTriggerPrimitive> & SlotProps) {
  return <TooltipTriggerPrimitive render={slotted('button', slot, render)} {...props} />
}

function TooltipContent({
  className,
  side = 'top',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  // UI SDK's own margins are 8 and 6.
  collisionPadding = 5,
  arrowPadding = 5,
  render,
  'data-slot': slot = 'tooltip-content',
  children,
  ...props
}: Omit<React.ComponentProps<typeof TooltipContentPrimitive>, 'children'> &
  SlotProps & { children?: React.ReactNode }) {
  const body = useBody()

  if (!body) {
    return null
  }

  return (
    <TooltipContentPrimitive
      container={body}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      arrowPadding={arrowPadding}
      render={slotted('div', slot, render)}
      className={cn(
        'z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-xl bg-foreground px-3 py-1.5 text-xs text-background has-data-[slot=kbd]:pe-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-lg data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
        className
      )}
      {...props}
    >
      {children}
      <TooltipArrow className='z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=inline-end]:top-1/2! data-[side=inline-end]:-start-1 data-[side=inline-end]:translate-x-[1.5px] rtl:data-[side=inline-end]:-translate-x-[1.5px] data-[side=inline-end]:-translate-y-1/2 data-[side=inline-start]:top-1/2! data-[side=inline-start]:-end-1 data-[side=inline-start]:translate-x-[-1.5px] rtl:data-[side=inline-start]:-translate-x-[-1.5px] data-[side=inline-start]:-translate-y-1/2 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:translate-x-[-1.5px] rtl:data-[side=left]:-translate-x-[-1.5px] data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:translate-x-[1.5px] rtl:data-[side=right]:-translate-x-[1.5px] data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5' />
    </TooltipContentPrimitive>
  )
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
