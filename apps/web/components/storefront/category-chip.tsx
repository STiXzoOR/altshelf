import type { IconSvgElement } from '@hugeicons/react'
import { Badge } from '@altshelf/ui/components/badge'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * One category, as a chip.
 *
 * Two shapes, because a category is two different things on two pages. On the browse page it is a filter the
 * reader turns on and off, and `aria-pressed` says which it is — colour alone would leave a reader who cannot
 * separate two greys with nothing. On the home page it is a way into that filter, and a link is what a reader
 * expects to be able to open in a new tab.
 *
 * A chip with a glyph is the App Store's category row: a small mark before the word, which is what lets a reader
 * find Games in a row of nine without reading all nine.
 */
interface CategoryChipProps {
  label: string
  /** The category's glyph, before the word. */
  icon?: IconSvgElement | undefined
  /** Where the chip goes. Given on the home page, where a chip navigates rather than filters. */
  href?: string
  pressed?: boolean
  onPress?: () => void
  className?: string | undefined
}

export function CategoryChip(props: CategoryChipProps) {
  const chipClassName = cn('h-8 shrink-0 gap-1.5 rounded-full px-3 text-sm', props.className)
  // apps.apple.com's chip is a white pill lifted by a shadow, and the secondary fill in dark; never a border.
  const restingClassName = cn(chipClassName, 'border-transparent bg-background shadow-sm dark:bg-muted')
  const glyph = props.icon === undefined ? null : <Icon icon={props.icon} size={14} strokeWidth={2} />

  if (props.href !== undefined) {
    return (
      <Badge
        data-slot='category-chip'
        variant='outline'
        render={<Link href={props.href} />}
        className={restingClassName}
      >
        {glyph}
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
      className={pressed ? chipClassName : restingClassName}
    >
      {glyph}
      {props.label}
    </Badge>
  )
}
