import * as React from 'react'
import { Input as InputPrimitive } from '@ui-sdk/react/input'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function Input({
  className,
  type,
  value,
  defaultValue,
  render,
  'data-slot': slot = 'input',
  ...props
}: Omit<React.ComponentProps<typeof InputPrimitive>, 'value' | 'defaultValue'> &
  SlotProps & { value?: string | undefined; defaultValue?: string | undefined }) {
  return (
    <InputPrimitive
      type={type}
      render={slotted('input', slot, render)}
      className={cn(
        'h-9 w-full min-w-0 rounded-3xl border border-transparent bg-input/50 px-3 py-1 text-base transition-[color,box-shadow,background-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:not-focus-visible:ring-destructive/20 md:text-sm dark:aria-invalid:border-destructive/50 dark:aria-invalid:not-focus-visible:ring-destructive/40',
        className
      )}
      {...(value === undefined ? {} : { value })}
      {...(defaultValue === undefined ? {} : { defaultValue })}
      {...props}
    />
  )
}

export { Input }
