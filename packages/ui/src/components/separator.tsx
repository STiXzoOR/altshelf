'use client'

import * as React from 'react'
import { Separator as SeparatorPrimitive } from '@ui-sdk/react/separator'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Separator({
  className,
  orientation = 'horizontal',
  render,
  'data-slot': slot = 'separator',
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive> & SlotProps) {
  return (
    <SeparatorPrimitive
      render={slotted('div', slot, render)}
      orientation={orientation}
      className={cn(
        'shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch',
        className
      )}
      {...props}
    />
  )
}

export { Separator }
