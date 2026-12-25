'use client'

import * as React from 'react'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Radio, RadioGroup as RadioGroupPrimitive, RadioIndicator } from '@ui-sdk/react/radio'
import { Icon } from '@altshelf/ui/components/icon'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

function RadioGroup({
  className,
  render,
  'data-slot': slot = 'radio-group',
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive> & SlotProps) {
  return (
    <RadioGroupPrimitive
      render={slotted('div', slot, render)}
      className={cn('grid w-full gap-3', className)}
      {...props}
    />
  )
}

interface RadioGroupItemProps extends React.ComponentProps<typeof Radio>, SlotProps {
  /** `lg` is a ring of 22px that fills under a check, for a list whose rows are the choice. */
  size?: 'default' | 'lg'
}

/** The large one's ring at rest is the approved third of the label colour, which `bg-input/90` would fill in. */
const LARGE = 'size-5.5 border-2 border-muted-foreground/55 bg-transparent data-checked:border-primary'

function RadioGroupItem({
  className,
  size = 'default',
  render,
  'data-slot': slot = 'radio-group-item',
  ...props
}: RadioGroupItemProps) {
  return (
    <Radio
      render={slotted('button', slot, render)}
      className={cn(
        'group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-transparent bg-input/90 outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:not-focus-visible:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:not-focus-visible:ring-destructive/40 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary',
        size === 'lg' && LARGE,
        className
      )}
      {...props}
    >
      <RadioIndicator
        render={slotted('span', 'radio-group-indicator', undefined)}
        className={cn('flex size-4 items-center justify-center', size === 'lg' && 'size-full')}
      >
        {size === 'lg' ? (
          <Icon icon={Tick02Icon} size={13} strokeWidth={3.4} />
        ) : (
          <span className='absolute top-1/2 start-1/2 size-2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground dark:size-2.5' />
        )}
      </RadioIndicator>
    </Radio>
  )
}

export { RadioGroup, RadioGroupItem }
