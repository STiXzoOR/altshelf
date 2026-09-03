import { Badge } from '@altshelf/ui/components/badge'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * One category, as a chip a reader can press.
 *
 * `aria-pressed` rather than colour alone: a chosen chip has to be distinguishable by something a reader can hear
 * and something a reader who cannot separate two greys can see.
 */
interface CategoryChipProps {
  label: string
  pressed: boolean
  onPress: () => void
  className?: string | undefined
}

export function CategoryChip(props: CategoryChipProps) {
  return (
    <Badge
      data-slot='category-chip'
      variant={props.pressed ? 'default' : 'outline'}
      render={<button type='button' aria-pressed={props.pressed} onClick={props.onPress} />}
      className={cn('h-8 px-3 text-sm', props.className)}
    >
      {props.label}
    </Badge>
  )
}
