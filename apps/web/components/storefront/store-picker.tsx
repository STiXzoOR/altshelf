'use client'

import * as React from 'react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@altshelf/ui/components/item'
import { RadioGroup, RadioGroupItem } from '@altshelf/ui/components/radio-group'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger
} from '@altshelf/ui/components/responsive-dialog'
import { cn } from '@altshelf/ui/lib/utils'
import { type StoreFilter, useStore } from '@/hooks/use-store'
import type { StoreOption } from '@/modules/shell/store-options'

/**
 * The store switcher where there is no sidebar to hold it (redesign §7.2): the menu's stores in the menu's words, as a
 * sheet, each with the one line on what Get does with it.
 *
 * It is a radio group, whose arrows move the check from store to store. Moving is not choosing: a choice asks the server
 * for the whole page again (ADR 0048), so it is made by a press, Space or Enter, and the sheet closes behind it. One
 * that was only moved to is forgotten.
 */
interface StorePickerProps {
  /** What opens it: a `StorePickerButton`. */
  trigger: React.ReactElement
  title: string
  options: readonly StoreOption[]
  /** What Get does with each store. */
  lines: Readonly<Record<StoreFilter, string>>
  /** What choosing one changes. */
  note: string
}

export function StorePicker(props: StorePickerProps) {
  const [store, setStore] = useStore()
  const [open, setOpen] = React.useState(false)
  /** Where the arrows have moved the check to, while the sheet is open. */
  const [moved, setMoved] = React.useState<StoreFilter>()
  const id = React.useId()

  function onOpenChange(next: boolean): void {
    setOpen(next)
    setMoved(undefined)
  }

  function choose(value: StoreFilter): void {
    onOpenChange(false)
    if (value !== store) {
      setStore(value)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogTrigger render={props.trigger} />
      <ResponsiveDialogContent className='sm:max-h-[calc(100dvh-var(--spacing)*8)] sm:grid-rows-[auto_minmax(0,1fr)]'>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{props.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{props.note}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className='pb-6 sm:pb-0'>
          <RadioGroup
            aria-label={props.title}
            value={moved ?? store}
            onValueChange={(value) => setMoved(props.options.find((option) => option.value === value)?.value)}
            className='gap-0 overflow-hidden rounded-3xl border border-border bg-card'
          >
            {props.options.map((option) => (
              <Item
                key={option.value}
                data-slot='store-picker-option'
                // A label, so the whole row is the control's.
                render={<label />}
                className='min-h-15 flex-nowrap rounded-none border-x-0 border-t-0 border-b-border px-3.5 py-2.5 last:border-b-0 hover:bg-muted'
              >
                <ItemMedia>
                  <Icon icon={option.icon} size={22} strokeWidth={1.8} className='text-primary' />
                </ItemMedia>
                <ItemContent className='gap-0'>
                  <ItemTitle id={`${id}-${option.value}`} className='text-body font-semibold'>
                    {option.label}
                  </ItemTitle>
                  <ItemDescription id={`${id}-${option.value}-line`} className='line-clamp-none text-callout'>
                    {props.lines[option.value]}
                  </ItemDescription>
                </ItemContent>
                <RadioGroupItem
                  value={option.value}
                  aria-labelledby={`${id}-${option.value}`}
                  aria-describedby={`${id}-${option.value}-line`}
                  onClick={() => choose(option.value)}
                />
              </Item>
            ))}
          </RadioGroup>
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

interface StorePickerButtonProps extends Omit<React.ComponentProps<'button'>, 'children' | 'type'> {
  /** What it chooses, for a reader: "Store". */
  label: string
  /** The word before the store: "for". */
  connective?: string | undefined
  /** The reader's store, in the switcher's words. */
  store: string
  /** `glass`, the pill on a page. `plain`, a row inside a sheet, where there is no glass on glass. */
  tone?: 'glass' | 'plain'
}

const TONES = {
  // 36px drawn, 44 to the finger.
  glass:
    "relative h-9 gap-1.5 px-3.5 text-sm material-glass after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
  plain: 'min-h-11 w-full justify-between gap-3 bg-muted px-4 text-body'
}

/** "for every store ⌄". What opens the picker hands it its behaviour, so it passes that on. */
export function StorePickerButton({
  label,
  connective,
  store,
  tone = 'glass',
  className,
  ...props
}: StorePickerButtonProps) {
  return (
    <button
      data-slot='store-picker-button'
      {...props}
      type='button'
      className={cn(
        'inline-flex max-w-full items-center rounded-full whitespace-nowrap text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        TONES[tone],
        className
      )}
    >
      <span className='min-w-0 truncate'>
        {/* The space is outside, where a reader's name for the button keeps it; at the start of the line it paints nothing. */}
        <span className='sr-only'>{label}:</span> {connective === undefined ? null : `${connective} `}
        <span className='font-semibold'>{store}</span>
      </span>
      <Icon icon={ArrowDown01Icon} size={14} strokeWidth={2.6} />
    </button>
  )
}
