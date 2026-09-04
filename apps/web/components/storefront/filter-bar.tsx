'use client'

import { ButtonGroup } from '@altshelf/ui/components/button-group'
import { cn } from '@altshelf/ui/lib/utils'
import { CategoryChip } from '@/components/storefront/category-chip'

/**
 * The category chips, and the count that tells a reader what pressing one did.
 *
 * The count is `aria-live` because filtering a list is otherwise silent: the rows change, and a reader using a
 * screen reader has pressed a control that appears to do nothing at all. §7.11 makes announcing it binding.
 */
export interface FilterOption<Value extends string> {
  value: Value
  label: string
}

interface FilterBarProps<Value extends string> {
  /** What the chips filter by, for a reader. */
  label: string
  options: readonly FilterOption<Value>[]
  value: Value
  onValueChange: (value: Value) => void
  /**
   * How many rows survived, already worded and pluralised by the caller.
   *
   * Omitted when the page announces the count somewhere else. Two live regions saying the same number is one
   * announcement a screen-reader user hears twice, which reads as a stutter rather than as a count.
   */
  resultLabel?: string
  className?: string | undefined
}

export function FilterBar<Value extends string>(props: FilterBarProps<Value>) {
  return (
    <div data-slot='filter-bar' className={cn('flex flex-col gap-2', props.className)}>
      <ButtonGroup
        aria-label={props.label}
        className='scroll-fade-x no-scrollbar w-full overflow-x-auto rounded-none border-0 shadow-none'
      >
        {props.options.map((option) => (
          <CategoryChip
            key={option.value}
            label={option.label}
            pressed={option.value === props.value}
            onPress={() => props.onValueChange(option.value)}
          />
        ))}
      </ButtonGroup>
      {props.resultLabel === undefined ? null : (
        <p data-slot='filter-bar-count' aria-live='polite' className='text-xs text-muted-foreground'>
          {props.resultLabel}
        </p>
      )}
    </div>
  )
}
