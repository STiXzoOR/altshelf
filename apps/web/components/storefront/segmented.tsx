'use client'

import { Icon } from '@altshelf/ui/components/icon'
import { ToggleGroup, ToggleGroupItem } from '@altshelf/ui/components/toggle-group'
import { cn } from '@altshelf/ui/lib/utils'
import { PAGE_TRAY, SEGMENT, TRACK } from '@/components/storefront/segmented-style'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * The iOS segmented control: a pill of glass, and the chosen segment a solid thumb raised on it (redesign §4.2).
 *
 * It is a UI SDK toggle group, which is where roving focus, the arrow keys and `aria-pressed` come from.
 *
 * A toggle group can empty itself when the pressed item is pressed again. A segmented control cannot: something is
 * always chosen, so an empty change is reported as the current value rather than passed on.
 *
 * The thumb is white on glass that is nearly white in light, so its depth and its word's weight say which one is chosen.
 * The group's spacing is one step rather than the registry's zero, because at zero the primitive rounds only the first
 * and the last segment.
 */
interface SegmentedProps<Value extends string> {
  /** What the group chooses between, for a reader. */
  label: string
  value: Value
  onValueChange: (value: Value) => void
  options: readonly SegmentedOption<Value>[]
  /**
   * What the control lies on. `panel` is a sheet or a dialog, which is glass already and has its own padding: the track
   * is solid there, and the tray bleeds into nothing but the 1px a segment answers a finger beyond it.
   */
  surface?: 'page' | 'panel' | undefined
  /**
   * `className` is `| undefined` explicitly: `exactOptionalPropertyTypes` is on, so a consumer forwarding its own
   * optional prop passes an explicit `undefined` rather than omitting one.
   */
  className?: string | undefined
}

export function Segmented<Value extends string>(props: SegmentedProps<Value>) {
  const isOnPanel = props.surface === 'panel'

  return (
    <div data-slot='segmented-tray' className={cn('no-scrollbar overflow-x-auto', isOnPanel ? 'py-px' : PAGE_TRAY)}>
      <ToggleGroup
        data-slot='segmented'
        aria-label={props.label}
        spacing={1}
        value={[props.value]}
        // The wrapper erases the primitive's value generic, so the chosen option is looked up rather than cast.
        // It also answers the other half: a toggle group can empty itself, and a segmented control cannot.
        onValueChange={(next) =>
          props.onValueChange(props.options.find((option) => option.value === next[0])?.value ?? props.value)
        }
        className={cn(TRACK, isOnPanel ? 'bg-secondary' : 'material-glass', props.className)}
      >
        {props.options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            data-slot='segmented-item'
            value={option.value}
            size='sm'
            className={cn(SEGMENT, 'aria-pressed:font-semibold aria-pressed:material-thumb')}
          >
            {option.icon === undefined ? null : <Icon icon={option.icon} size={18} strokeWidth={1.75} />}
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
