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
import { IntentLink } from '@/components/storefront/intent-link'
import { StoreIcon } from '@/components/storefront/store-icon'
import { type StoreFilter, useStore } from '@/hooks/use-store'
import type { StoreOption } from '@/modules/shell/store-options'

/** The line under the stores, for a reader who has none of them. */
export interface StorePickerHelp {
  /** What the line opens with: "New to this?" */
  lead: string
  /** The link's own words. */
  label: string
  href: string
}

/**
 * The store switcher where there is no sidebar to hold it (redesign §7.2): the menu's stores by their full names, as
 * a sheet, each with the one line on what Get does with it.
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
  /** Each store by its full name, which a row has the room for and the trigger has not. */
  names: Readonly<Record<StoreFilter, string>>
  /** What Get does with each store. */
  lines: Readonly<Record<StoreFilter, string>>
  /** What choosing one changes. */
  note: string
  closeLabel: string
  /** What stands under the stores: the appearance and the settings, where the picker is the way to them. */
  children?: React.ReactNode
  /** The last line: the way to the page that explains what a store is. */
  help?: StorePickerHelp | undefined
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
      <ResponsiveDialogContent
        closeLabel={props.closeLabel}
        className='sm:max-h-[calc(100dvh-var(--spacing)*8)] sm:grid-rows-[auto_minmax(0,1fr)]'
      >
        <ResponsiveDialogHeader className='ps-6.25 sm:ps-0'>
          <ResponsiveDialogTitle>{props.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{props.note}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        {/* As wide as a segmented control bleeds for its shadow, or that would scroll the sheet sideways. */}
        <ResponsiveDialogBody className='flex flex-col gap-6 px-6.25 pb-6 sm:-mx-2.5 sm:px-2.5 sm:pb-0'>
          <RadioGroup
            aria-label={props.title}
            value={moved ?? store}
            onValueChange={(value) => setMoved(props.options.find((option) => option.value === value)?.value)}
            className='shrink-0 gap-0 overflow-hidden rounded-3xl border border-border bg-card'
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
                  <StoreIcon option={option} size={36} />
                </ItemMedia>
                <ItemContent className='gap-0'>
                  <ItemTitle id={`${id}-${option.value}`} className='text-body font-semibold'>
                    {props.names[option.value]}
                  </ItemTitle>
                  <ItemDescription id={`${id}-${option.value}-line`} className='line-clamp-none text-callout'>
                    {props.lines[option.value]}
                  </ItemDescription>
                </ItemContent>
                <RadioGroupItem
                  size='lg'
                  value={option.value}
                  aria-labelledby={`${id}-${option.value}`}
                  aria-describedby={`${id}-${option.value}-line`}
                  onClick={() => choose(option.value)}
                  // A radio leaves Enter to the form it is in, and there is none here to send.
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      choose(option.value)
                    }
                  }}
                />
              </Item>
            ))}
          </RadioGroup>
          {props.children}
          {props.help === undefined ? null : (
            <p
              data-slot='store-picker-help'
              className='-my-3 flex flex-wrap items-center justify-center gap-x-1 text-callout text-muted-foreground'
            >
              {props.help.lead}{' '}
              <IntentLink
                href={props.help.href}
                onClick={() => onOpenChange(false)}
                className='inline-flex min-h-11 items-center rounded-xs font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30'
              >
                {props.help.label}
              </IntentLink>
            </p>
          )}
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

interface StorePickerButtonProps extends Omit<React.ComponentProps<'button'>, 'children' | 'type'> {
  /** What it chooses, for a reader: "Store". */
  label: string
  /** The reader's store. */
  option: StoreOption
  /** `glass`, the pill on a page. `plain`, a row inside a sheet, where there is no glass on glass. */
  tone?: 'glass' | 'plain'
}

const TONES = {
  // 36px drawn, 44 to the finger.
  glass:
    "relative h-9 shrink-0 gap-1.5 ps-1.5 pe-2.5 text-sm font-medium material-glass after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
  plain: 'min-h-11 w-full gap-3 bg-muted ps-2.5 pe-4 text-body font-medium'
}

/**
 * The store pill: its icon, its name, a chevron. In a title's accessory it drops the name when the title leaves it less
 * than the longest one needs: 10.25rem, which is 164px, or 174 in an iPhone's own text size. What opens the picker hands it its behaviour, so it passes that on.
 */
export function StorePickerButton({ label, option, tone = 'glass', className, ...props }: StorePickerButtonProps) {
  return (
    <button
      {...props}
      // Its own name and not the trigger's, for the focus to find it on the page a choice brings.
      data-slot='store-picker-button'
      type='button'
      aria-label={`${label}: ${option.label}`}
      className={cn(
        'inline-flex items-center rounded-full whitespace-nowrap text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        TONES[tone],
        className
      )}
    >
      <StoreIcon option={option} size={24} />
      <span className='@max-[10.25rem]/accessory:hidden'>{option.label}</span>
      <Icon
        icon={ArrowDown01Icon}
        size={14}
        strokeWidth={2.6}
        {...(tone === 'plain' ? { className: 'ms-auto' } : {})}
      />
    </button>
  )
}
