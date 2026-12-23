import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { tintStyle } from '@/lib/tint'

/**
 * `apps.apple.com`'s category tile (spec §20.6): sixteen by nine, rounded at 12, the category's colour through the
 * tint pair (ADR 0040) lightened towards the top, the name at title-2 bold in the 16px corner at the foot, the
 * glyph at the top-right. Under a hover-capable pointer the App Store's soft-light scrim darkens it; nothing
 * scales and nothing lifts.
 *
 * It is one link into browse filtered by the category, named for the category alone: the glyph is decoration to a
 * reader who already has the word.
 */
interface CategoryTileProps {
  label: string
  href: string
  icon: IconSvgElement
  /** The category's colour, as canonical oklch. Without it the key colour is the tile, which is AltShelf's own. */
  tint?: string | undefined
  className?: string | undefined
}

/** `.hover-wrapper:after`, as on every App Store card: rgba(51,51,51,.3) in soft-light, 210ms in and 100 out. */
const HOVER_SCRIM =
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-[rgb(51_51_51/0.3)] after:opacity-0 after:mix-blend-soft-light after:transition-opacity after:duration-100 after:ease-in hover:after:opacity-100 hover:after:duration-200 hover:after:ease-out motion-reduce:after:transition-none'

export function CategoryTile(props: CategoryTileProps) {
  return (
    <IntentLink
      data-slot='category-tile'
      href={props.href}
      style={tintStyle(props.tint)}
      className={cn(
        'group/tile relative isolate flex aspect-video flex-col justify-end overflow-hidden rounded-lg bg-tint p-4 text-tint-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        HOVER_SCRIM,
        props.className
      )}
    >
      {/* The App Store's tile is a top-to-bottom gradient of the colour lightened a tenth to itself. */}
      <span
        aria-hidden='true'
        data-slot='category-tile-wash'
        className='absolute inset-0 -z-10 bg-linear-to-b from-white/10 to-transparent'
      />
      <span aria-hidden='true' data-slot='category-tile-icon' className='absolute top-3 right-3'>
        <Icon icon={props.icon} size={48} strokeWidth={1.5} />
      </span>
      <span data-slot='category-tile-label' className='relative truncate text-title-2 font-bold'>
        {props.label}
      </span>
    </IntentLink>
  )
}
