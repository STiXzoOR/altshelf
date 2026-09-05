'use client'

import type { IconSvgElement } from '@hugeicons/react'
import { cn } from '@altshelf/ui/lib/utils'
import { CategoryChip } from '@/components/storefront/category-chip'

/**
 * The category chips, and the count that tells a reader what pressing one did.
 *
 * The chips are separate pills in one scrolling row, each with its glyph, as the App Store's category row across
 * the top of its Apps page is; below `lg` the row runs under the gutter to the screen's edge as a shelf does. It
 * was a joined `ButtonGroup` once, which read as a segmented control that had lost its tray.
 *
 * The count is `aria-live` because filtering a list is otherwise silent: the rows change, and a reader using a
 * screen reader has pressed a control that appears to do nothing at all. §7.11 makes announcing it binding.
 */
export interface FilterOption<Value extends string> {
  value: Value
  label: string
  /** The category's glyph, before the word. */
  icon?: IconSvgElement | undefined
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
      <div
        role='group'
        aria-label={props.label}
        data-slot='filter-bar-chips'
        className='no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0'
      >
        {props.options.map((option) => (
          <CategoryChip
            key={option.value}
            label={option.label}
            icon={option.icon}
            pressed={option.value === props.value}
            onPress={() => props.onValueChange(option.value)}
          />
        ))}
      </div>
      {props.resultLabel === undefined ? null : (
        <p data-slot='filter-bar-count' aria-live='polite' className='text-xs text-muted-foreground'>
          {props.resultLabel}
        </p>
      )}
    </div>
  )
}
