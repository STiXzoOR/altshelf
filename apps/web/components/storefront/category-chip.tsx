import { Badge } from '@altshelf/ui/components/badge'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * One category, as a chip.
 *
 * Two shapes, because a category is two different things on two pages. On the browse page it is a filter the
 * reader turns on and off, and `aria-pressed` says which it is — colour alone would leave a reader who cannot
 * separate two greys with nothing. On the home page it is a way into that filter, and a link is what a reader
 * expects to be able to open in a new tab.
 */
interface CategoryChipProps {
  label: string
  /** Where the chip goes. Given on the home page, where a chip navigates rather than filters. */
  href?: string
  pressed?: boolean
  onPress?: () => void
  className?: string | undefined
}

export function CategoryChip(props: CategoryChipProps) {
  const chipClassName = cn('h-8 px-3 text-sm', props.className)

  if (props.href !== undefined) {
    return (
      <Badge data-slot='category-chip' variant='outline' render={<Link href={props.href} />} className={chipClassName}>
        {props.label}
      </Badge>
    )
  }

  const pressed = props.pressed ?? false

  return (
    <Badge
      data-slot='category-chip'
      variant={pressed ? 'default' : 'outline'}
      render={<button type='button' aria-pressed={pressed} onClick={props.onPress} />}
      className={chipClassName}
    >
      {props.label}
    </Badge>
  )
}
