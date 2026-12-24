import type { IconSvgElement } from '@hugeicons/react'
import type { AppView } from '@altshelf/constants/catalog'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'
import { fourCornerGradient } from '@/lib/four-corner'
import { tintPair, tintStyle } from '@/lib/tint'

/**
 * A category as one coloured link (redesign §4.3, recipe D): the ground is painted from the colours of the apps in it,
 * its name stands at the foot, and two of those apps lie in the corner.
 *
 * Every colour goes through the tint pair first, so white reads on each of them and on any mixture of two. A category
 * whose apps published no colour keeps its own.
 */
interface CategoryTileProps {
  label: string
  href: string
  /** The category's glyph, for a corner with no app to show. */
  icon: IconSvgElement
  /** The apps in the category, best first. Their colours paint the tile and the first two icons lie on it. */
  apps?: readonly AppView[] | undefined
  /** The category's own colour, as canonical oklch, for when its apps published none. */
  tint?: string | undefined
  className?: string | undefined
}

const ICONS = 2
/** The two icons lie as if dropped there. */
const LYING = ['-rotate-8', '-ms-2 translate-y-1.5 rotate-6'] as const

/** A mature app's icon needs the control that lifts its blur, and a link holds no control. */
const isShowable = (app: AppView): boolean => app.sensitive !== true && app.iconHealthy !== false && app.iconUrl !== ''

export function CategoryTile(props: CategoryTileProps) {
  const apps = props.apps ?? []
  const ground = fourCornerGradient(apps.flatMap((app) => tintPair(app.tint)?.tint ?? []))
  const shown = apps.filter(isShowable).slice(0, ICONS)

  return (
    <IntentLink
      data-slot='category-tile'
      href={props.href}
      style={tintStyle(props.tint)}
      className={cn(
        'relative isolate flex h-26 items-end overflow-hidden rounded-2xl bg-tint p-3.5 text-title-3 font-bold text-white shadow-sm transition-[scale] duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-97 motion-reduce:transition-none',
        props.className
      )}
    >
      {ground === undefined ? null : (
        <span
          aria-hidden='true'
          data-slot='category-tile-ground'
          style={{ background: ground }}
          className='absolute inset-0 -z-10'
        />
      )}
      <span aria-hidden='true' data-slot='category-tile-corner' className='absolute end-3 top-3 flex'>
        {shown.length === 0 ? (
          <Icon icon={props.icon} size={36} strokeWidth={1.5} />
        ) : (
          shown.map((app, index) => (
            <AppIcon key={app.bundleId} app={app} size='card' className={cn('size-9', LYING[index])} />
          ))
        )}
      </span>
      <span data-slot='category-tile-label' className='truncate'>
        {props.label}
      </span>
    </IntentLink>
  )
}
