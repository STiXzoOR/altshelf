import { Badge } from '@altshelf/ui/components/badge'
import { Toggle } from '@altshelf/ui/components/toggle'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * One category, as a pill of glass over the page's wash (redesign §4.2).
 *
 * Two shapes, because a category is two different things. Where it is a way into a page it is a link, which is what a
 * reader expects to be able to open in a new tab. Where it is a filter it is a toggle, and `aria-pressed` says whether
 * it is on: colour alone would leave a reader who cannot separate two greys with nothing.
 */
interface CategoryChipProps {
  label: string
  /** Where the chip goes. Given where a chip navigates rather than filters. */
  href?: string | undefined
  pressed?: boolean | undefined
  onPress?: (() => void) | undefined
  className?: string | undefined
}

/** 34px tall, and 46 to a finger through the `::after`, which a clipped pill would lose. */
const CHIP =
  'relative h-8.5 shrink-0 overflow-visible rounded-full px-3.75 text-sm font-medium text-foreground after:absolute after:inset-x-0 after:-inset-y-1.5'

export function CategoryChip(props: CategoryChipProps) {
  if (props.href !== undefined) {
    return (
      <Badge
        data-slot='category-chip'
        variant='outline'
        render={<IntentLink href={props.href} />}
        className={cn(CHIP, 'material-glass', props.className)}
      >
        {props.label}
      </Badge>
    )
  }

  return (
    <Toggle
      data-slot='category-chip'
      pressed={props.pressed ?? false}
      onPressedChange={() => props.onPress?.()}
      className={cn(
        CHIP,
        'not-data-pressed:material-glass data-pressed:text-primary-foreground data-pressed:material-tinted',
        props.className
      )}
    >
      {props.label}
    </Toggle>
  )
}
