import type { IconSvgElement } from '@hugeicons/react'
import { Badge } from '@altshelf/ui/components/badge'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * One category, as `apps.apple.com`'s chip across the top of the Apps tab (spec §20.6): 29px, rounded at 9, white
 * on the small shadow, 10px of padding, a 16px glyph in the category's colour before the word at headline
 * semibold — never a border.
 *
 * Two shapes, because a category is two different things on two pages. On the browse page it is a filter the
 * reader turns on and off, and `aria-pressed` says which it is — colour alone would leave a reader who cannot
 * separate two greys with nothing. On the home page it is a way into that filter, and a link is what a reader
 * expects to be able to open in a new tab.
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
  const chipClassName = cn('h-7.25 shrink-0 gap-1.5 rounded-md px-2.5 text-headline font-semibold', props.className)
  // `bg-chip`: white on the light page and the App Store's `#363638` in dark, opaque either way so the chip reads
  // over the ambient wash, on the small shadow.
  const restingClassName = cn(chipClassName, 'border-transparent bg-chip text-foreground shadow-sm')
  const glyph =
    props.icon === undefined ? null : <Icon icon={props.icon} size={16} strokeWidth={2} className='text-primary' />

  if (props.href !== undefined) {
    return (
      <Badge
        data-slot='category-chip'
        variant='outline'
        render={<IntentLink href={props.href} />}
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
      className={pressed ? cn(chipClassName, '[&_svg]:text-primary-foreground') : restingClassName}
    >
      {glyph}
      {props.label}
    </Badge>
  )
}
