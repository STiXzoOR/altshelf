'use client'

import * as React from 'react'
import { Switch as SwitchPrimitive, SwitchThumb } from '@ui-sdk/react/switch'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Switch({
  className,
  size = 'default',
  render,
  'data-slot': slot = 'switch',
  ...props
}: React.ComponentProps<typeof SwitchPrimitive> &
  SlotProps & {
    /** `lg` is iOS's own, for a row that a finger turns. */
    size?: 'sm' | 'default' | 'lg'
  }) {
  return (
    <SwitchPrimitive
      render={slotted('button', slot, render)}
      data-size={size}
      className={cn(
        'peer group/switch relative inline-flex shrink-0 items-center rounded-full border-2 transition-all outline-none group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:not-focus-visible:ring-destructive/20 data-[size=default]:h-5 data-[size=default]:w-11 data-[size=lg]:h-8 data-[size=lg]:w-13 data-[size=sm]:h-4 data-[size=sm]:w-7 dark:aria-invalid:border-destructive/50 dark:aria-invalid:not-focus-visible:ring-destructive/40 data-checked:border-primary data-checked:bg-primary group-has-[:focus-visible]/field-label:data-checked:border-primary data-unchecked:border-transparent data-unchecked:bg-input/90 group-has-[:focus-visible]/field-label:data-unchecked:border-transparent data-disabled:cursor-not-allowed data-disabled:opacity-50',
        className
      )}
      {...props}
    >
      <SwitchThumb
        className={cn(
          'pointer-events-none block rounded-full shadow-sm ring-0 transition-transform group-data-[size=default]/switch:h-4 group-data-[size=default]/switch:w-6 group-data-[size=lg]/switch:size-7 group-data-[size=sm]/switch:h-3 group-data-[size=sm]/switch:w-4 data-checked:translate-x-[calc(100%-8px)] rtl:data-checked:-translate-x-[calc(100%-8px)] data-unchecked:translate-x-0 rtl:data-unchecked:-translate-x-0',
          size === 'lg'
            ? 'bg-white'
            : 'bg-background not-dark:bg-clip-padding dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground'
        )}
      />
    </SwitchPrimitive>
  )
}

export { Switch }
