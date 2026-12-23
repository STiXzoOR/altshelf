'use client'

import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { ToggleGroup, ToggleGroupItem } from '@altshelf/ui/components/toggle-group'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'

/**
 * The iOS segmented control, and the sidebar's list form of the same choice.
 *
 * It is a UI SDK toggle group, which is where roving focus, the arrow keys and `aria-pressed` come from. The
 * Astro original hand-rolled `role="radiogroup"` over plain buttons and supported no keyboard navigation at all,
 * which is the kind of thing a primitive exists to stop being rewritten per component.
 *
 * `@coss/segmented-control` was evaluated and rejected — the drift ledger records it. It is a bundle of classes
 * rather than a primitive, so adopting it would mean overriding a look instead of composing a behaviour.
 *
 * A toggle group can empty itself when the pressed item is pressed again. A segmented control cannot: something is
 * always chosen, so an empty change is reported as the current value rather than passed on.
 *
 * The group's spacing is one step rather than the registry's zero: at zero the primitive rounds the first and last
 * segment at 3xl, which left "All" a pill inside a tray rounded at lg. iOS rounds every segment the same, one step
 * inside the tray's corner, and the step of space between segments is invisible because only the chosen one has
 * a ground.
 */
const segmentedVariants = cva('', {
  variants: {
    variant: {
      // apps.apple.com's `.segmented-control`: a 30px pill on the secondary fill, the chosen segment the raised
      // thumb, which is lighter than its track in both schemes.
      segmented: 'w-full rounded-full bg-secondary p-0.5',
      /** The sidebar's rows: the same row the primary navigation draws, so the two groups read as one list. */
      rows: 'w-full items-stretch'
    }
  },
  defaultVariants: { variant: 'segmented' }
})

const segmentVariants = cva('', {
  variants: {
    variant: {
      segmented:
        // `.segment`: 13 / 18 semibold at 6 × 16, 30 tall in the 34px selector (the charts dump).
        'h-7.5 grow shrink-0 rounded-full px-4 text-body font-semibold aria-pressed:material-thumb',
      rows: 'h-8 justify-start gap-2 rounded-md px-3 text-sm font-normal text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-pressed:bg-sidebar-accent aria-pressed:font-medium aria-pressed:text-sidebar-accent-foreground'
    }
  },
  defaultVariants: { variant: 'segmented' }
})

export interface SegmentedOption<Value extends string> {
  value: Value
  label: string
  icon?: IconSvgElement
}

interface SegmentedProps<Value extends string> extends VariantProps<typeof segmentedVariants> {
  /** What the group chooses between, for a reader. */
  label: string
  value: Value
  onValueChange: (value: Value) => void
  options: readonly SegmentedOption<Value>[]
  /**
   * `className` is `| undefined` explicitly: `exactOptionalPropertyTypes` is on, so a consumer forwarding its own
   * optional prop passes an explicit `undefined` rather than omitting one.
   */
  className?: string | undefined
}

/**
 * The scroller around the control, bled by what it would otherwise clip: the chosen segment's shadow — 12px, for the
 * thumb's 2px 8px — above and below at every width, the gutter on a phone so the tray runs to the screen's
 * edge as every strip does, and 10px from `sm` for the shadow's sides. A scroller clips at its own box, and the
 * control's 2px of padding cannot hold a shadow (2026-09-07).
 */
const TRAY = 'no-scrollbar -mx-6.25 -my-3 overflow-x-auto px-6.25 py-3 sm:-mx-2.5 sm:px-2.5'

export function Segmented<Value extends string>(props: SegmentedProps<Value>) {
  const variant = props.variant ?? 'segmented'

  const group = (
    <ToggleGroup
      data-slot='segmented'
      data-variant={variant}
      aria-label={props.label}
      spacing={variant === 'rows' ? 0.5 : 1}
      orientation={variant === 'rows' ? 'vertical' : 'horizontal'}
      value={[props.value]}
      // The wrapper erases the primitive's value generic, so the chosen option is looked up rather than cast.
      // It also answers the other half: a toggle group can empty itself, and a segmented control cannot.
      onValueChange={(next) =>
        props.onValueChange(props.options.find((o) => o.value === next[0])?.value ?? props.value)
      }
      className={cn(segmentedVariants({ variant }), props.className)}
    >
      {props.options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          data-slot='segmented-item'
          value={option.value}
          size='sm'
          className={segmentVariants({ variant })}
        >
          {option.icon === undefined ? null : (
            <Icon
              icon={option.icon}
              size={18}
              // The sidebar's rows draw their glyphs at the same weight as the primary navigation's.
              strokeWidth={variant === 'rows' ? 2 : 1.75}
              {...(variant === 'rows' ? { className: 'text-primary' } : {})}
            />
          )}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )

  if (variant !== 'segmented') {
    return group
  }

  return (
    <div data-slot='segmented-tray' className={TRAY}>
      {group}
    </div>
  )
}
