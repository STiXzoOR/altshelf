'use client'

import * as React from 'react'
import {
  Autocomplete as AutocompletePrimitive,
  AutocompleteContent as AutocompleteContentPrimitive,
  AutocompleteEmpty as AutocompleteEmptyPrimitive,
  AutocompleteGroup as AutocompleteGroupPrimitive,
  AutocompleteGroupLabel as AutocompleteGroupLabelPrimitive,
  AutocompleteInput as AutocompleteInputPrimitive,
  AutocompleteItem as AutocompleteItemPrimitive,
  AutocompleteList as AutocompleteListPrimitive
} from '@ui-sdk/react/autocomplete'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { OVERLAY_BODY_CLASSNAME, OVERLAY_ZOOM_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * A text field that suggests as the reader types. The text is the value, so a form around it sends what was typed.
 *
 * It weighs as much as every other overlay here together, so a page loads it when a field is used and never before.
 */
function Autocomplete(props: React.ComponentProps<typeof AutocompletePrimitive>) {
  const body = useBody()

  return <AutocompletePrimitive container={body ?? null} {...props} />
}

/** Draws nothing of its own: `render` is the field, an `InputGroupInput` or an `Input`. */
function AutocompleteInput({
  render,
  'data-slot': slot = 'autocomplete-input',
  ...props
}: React.ComponentProps<typeof AutocompleteInputPrimitive> & SlotProps) {
  return <AutocompleteInputPrimitive render={slotted('input', slot, render)} {...props} />
}

interface AutocompleteContentProps
  extends Omit<React.ComponentProps<typeof AutocompleteContentPrimitive>, 'children'>, SlotProps {
  children?: React.ReactNode
}

function AutocompleteContent({
  className,
  children,
  align = 'start',
  sideOffset = 4,
  // UI SDK's own margin is 8.
  collisionPadding = 5,
  render,
  'data-slot': slot = 'autocomplete-content',
  ...props
}: AutocompleteContentProps) {
  if (!useBody()) {
    return null
  }

  return (
    <AutocompleteContentPrimitive
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      render={slotted('div', slot, render)}
      className={cn(
        'z-50 max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl p-1.5 text-popover-foreground outline-none material-glass-thick',
        OVERLAY_ZOOM_CLASSNAME,
        className
      )}
      {...props}
    >
      <div data-slot='autocomplete-body' className={OVERLAY_BODY_CLASSNAME}>
        {children}
      </div>
    </AutocompleteContentPrimitive>
  )
}

function AutocompleteList({
  render,
  'data-slot': slot = 'autocomplete-list',
  ...props
}: React.ComponentProps<typeof AutocompleteListPrimitive> & SlotProps) {
  return <AutocompleteListPrimitive render={slotted('div', slot, render)} {...props} />
}

function AutocompleteGroup({
  className,
  render,
  'data-slot': slot = 'autocomplete-group',
  ...props
}: React.ComponentProps<typeof AutocompleteGroupPrimitive> & SlotProps) {
  return (
    <AutocompleteGroupPrimitive
      render={slotted('div', slot, render)}
      className={cn('not-first:mt-1.5', className)}
      {...props}
    />
  )
}

/** A word on glass is the label colour, or a strong share of it. */
function AutocompleteGroupLabel({
  className,
  render,
  'data-slot': slot = 'autocomplete-group-label',
  ...props
}: React.ComponentProps<typeof AutocompleteGroupLabelPrimitive> & SlotProps) {
  return (
    <AutocompleteGroupLabelPrimitive
      render={slotted('div', slot, render)}
      className={cn('px-2.5 pt-1.5 pb-1 text-xs font-semibold text-foreground/75', className)}
      {...props}
    />
  )
}

/** One suggestion. `render` a link in it, and a press or Enter follows the link. A plain fill marks the current one. */
function AutocompleteItem({
  className,
  render,
  'data-slot': slot = 'autocomplete-item',
  ...props
}: React.ComponentProps<typeof AutocompleteItemPrimitive> & SlotProps) {
  return (
    <AutocompleteItemPrimitive
      render={slotted('div', slot, render)}
      className={cn(
        'flex min-h-9 cursor-default items-center gap-2.5 rounded-2xl px-2.5 py-1.5 text-sm outline-none select-none any-pointer-coarse:min-h-11 data-highlighted:bg-foreground/10',
        className
      )}
      {...props}
    />
  )
}

function AutocompleteEmpty({
  className,
  render,
  'data-slot': slot = 'autocomplete-empty',
  ...props
}: React.ComponentProps<typeof AutocompleteEmptyPrimitive> & SlotProps) {
  return (
    <AutocompleteEmptyPrimitive
      render={slotted('div', slot, render)}
      className={cn('px-2.5 py-3 text-center text-sm text-foreground/75', className)}
      {...props}
    />
  )
}

export {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList
}
