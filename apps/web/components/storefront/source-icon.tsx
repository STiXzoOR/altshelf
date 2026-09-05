import Image from 'next/image'
import type { SourceView } from '@altshelf/constants/catalog'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * The mark's ground and the size of its monogram. A tile sits on the muted surface, as an app icon's fallback does.
 * A hero sits on the tint: a 192px muted disc with a 16px letter read as a broken image on a source's header, and
 * the nearest thing the App Store draws is a monogram on a translucent white over the colour.
 */
const sourceIconVariants = cva('relative grid size-full place-items-center overflow-hidden rounded-full', {
  variants: {
    size: {
      tile: 'bg-muted',
      hero: 'bg-tint-foreground/20'
    }
  },
  defaultVariants: { size: 'tile' }
})

const fallbackVariants = cva('font-semibold', {
  variants: {
    size: {
      tile: 'text-base text-muted-foreground',
      hero: 'text-4xl text-tint-foreground lg:text-5xl'
    }
  },
  defaultVariants: { size: 'tile' }
})

/** The broken-image cover `app-icon` explains: the ground and the initial, drawn only while the image is broken. */
const BROKEN_IMAGE =
  'before:absolute before:inset-0 before:bg-muted after:absolute after:inset-0 after:grid after:place-items-center after:text-base after:font-semibold after:text-muted-foreground after:content-[attr(data-initial)]'

/**
 * A source's mark: round, where an app's icon is a squircle. The shape is the difference between a publisher and
 * an app at a glance, which is the one thing a directory row has to get right.
 *
 * Same two fallbacks as `app-icon`, for the same reasons — the initial underneath, and no request at all for a URL
 * the indexer has already marked unreachable.
 */
interface SourceIconProps extends VariantProps<typeof sourceIconVariants> {
  source: SourceView
  className?: string | undefined
}

export function SourceIcon(props: SourceIconProps) {
  const source = props.source
  const size = props.size ?? 'tile'
  // Narrowed to a value rather than a boolean, so the element below needs no non-null assertion.
  const artwork = source.iconHealthy === false || source.iconUrl === '' ? undefined : source.iconUrl
  const initial = [...source.name][0]?.toUpperCase() ?? ''

  return (
    <span data-slot='source-icon' data-size={size} className={cn(sourceIconVariants({ size }), props.className)}>
      <span aria-hidden='true' data-slot='source-icon-fallback' className={fallbackVariants({ size })}>
        {initial}
      </span>
      {artwork === undefined ? null : (
        <Image
          data-slot='source-icon-image'
          data-initial={initial}
          src={artwork}
          alt=''
          fill
          sizes='48px'
          unoptimized={!isOptimisableImage(artwork)}
          className={cn('object-cover', BROKEN_IMAGE)}
        />
      )}
    </span>
  )
}
