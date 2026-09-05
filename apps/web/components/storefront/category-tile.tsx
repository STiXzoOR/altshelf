import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'
import { tintStyle } from '@/lib/tint'

/**
 * The App Store's category tile: a coloured card, the category's glyph large in its top-right corner, its name at
 * the foot, five across on a desktop and two on a phone.
 *
 * The whole tile is the link and the name is its accessible name; the glyph is decoration a reader already has
 * the words for. The colour is the category's, through the tint pair (ADR 0040): `tintPair` has already darkened
 * it until white reads, so the words are solid, and the wash from light to dark over it is what gives the App
 * Store's tiles their depth without a second colour. Over the tint, `white` and `black` are Tailwind's own, as they
 * are over a screenshot, because the ground under them varies per tile.
 */
interface CategoryTileProps {
  label: string
  href: string
  icon: IconSvgElement
  /** The category's colour, as canonical oklch. Without it the key colour is the tile. */
  tint?: string | undefined
  className?: string | undefined
}

export function CategoryTile(props: CategoryTileProps) {
  return (
    <Link
      data-slot='category-tile'
      href={props.href}
      style={tintStyle(props.tint)}
      className={cn(
        'group/tile relative isolate flex aspect-video flex-col justify-end overflow-hidden rounded-2xl bg-tint p-4 text-tint-foreground shadow-sm transition-[opacity,box-shadow] duration-200 ease-out outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/30 active:opacity-70 motion-reduce:transition-none dark:shadow-none',
        props.className
      )}
    >
      <span
        aria-hidden='true'
        data-slot='category-tile-wash'
        className='absolute inset-0 -z-10 bg-linear-to-b from-white/20 via-transparent to-black/15'
      />
      <span
        aria-hidden='true'
        data-slot='category-tile-icon'
        className='absolute top-3 right-3 transition-transform duration-200 ease-out group-hover/tile:scale-105 motion-reduce:transition-none'
      >
        <Icon icon={props.icon} size={44} strokeWidth={1.5} />
      </span>
      <span data-slot='category-tile-label' className='relative truncate text-base font-semibold'>
        {props.label}
      </span>
    </Link>
  )
}
