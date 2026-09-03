'use client'

import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { ToggleGroup, ToggleGroupItem } from '@altshelf/ui/components/toggle-group'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'

/**
 * The iOS segmented control, and the sidebar's list form of the same choice.
 *
 * It is a Base UI toggle group, which is where roving focus, the arrow keys and `aria-pressed` come from. The
 * Astro original hand-rolled `role="radiogroup"` over plain buttons and supported no keyboard navigation at all,
 * which is the kind of thing a primitive exists to stop being rewritten per component.
 *
 * `@coss/segmented-control` was evaluated and rejected — the drift ledger records it. It is a bundle of classes
 * rather than a primitive, so adopting it would mean overriding a look instead of composing a behaviour.
 *
 * A toggle group can empty itself when the pressed item is pressed again. A segmented control cannot: something is
 * always chosen, so an empty change is reported as the current value rather than passed on.
 */
const segmentedVariants = cva('', {
  variants: {
    variant: {
      segmented: 'w-full rounded-lg bg-muted p-0.5',
      rows: 'w-full items-stretch gap-0'
    }
  },
  defaultVariants: { variant: 'segmented' }
})

const segmentVariants = cva('', {
  variants: {
    variant: {
      segmented: 'h-7 flex-1 rounded-md px-2.5 text-sm font-medium aria-pressed:bg-background aria-pressed:shadow-sm',
      rows: 'min-h-11 justify-start gap-2.5 rounded-md px-1 text-base text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-transparent aria-pressed:font-semibold aria-pressed:text-foreground'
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

export function Segmented<Value extends string>(props: SegmentedProps<Value>) {
  const variant = props.variant ?? 'segmented'

  return (
    <ToggleGroup
      data-slot='segmented'
      data-variant={variant}
      aria-label={props.label}
      spacing={0}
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
          {option.icon === undefined ? null : <Icon icon={option.icon} size={18} />}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
