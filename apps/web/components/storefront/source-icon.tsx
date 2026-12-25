import Image from 'next/image'
import type { SourceView } from '@altshelf/constants/catalog'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * The mark's ground and the size of its monogram. A tile sits on the muted surface, as an app icon's fallback does.
 * A hero sits on the tint: a 192px muted tile with a 16px letter read as a broken image on a source's header, and
 * the nearest thing the App Store draws is a monogram on a translucent white over the colour.
 */
const sourceIconVariants = cva(
  'relative grid size-full place-items-center overflow-hidden rounded-icon artwork-stroke',
  {
    variants: {
      size: {
        tile: 'bg-muted',
        hero: 'bg-tint-foreground/20'
      }
    },
    defaultVariants: { size: 'tile' }
  }
)

const fallbackVariants = cva('font-semibold peer-[[data-loaded]:not([data-broken])]/art:invisible', {
  variants: {
    size: {
      tile: 'text-base text-muted-foreground',
      hero: 'text-4xl text-tint-foreground lg:text-5xl'
    }
  },
  defaultVariants: { size: 'tile' }
})

/** Hidden once `deferred-images` has marked it failed, as `app-icon` explains, so the initial under it shows. */
const BROKEN_IMAGE = 'data-broken:invisible'

/** What each size is painted at: a chart card's box is up to 82, the header's 128, 160 and 194. */
const SIZES = { tile: '96px', hero: '(min-width: 1000px) 194px, 128px' } as const

/**
 * A source's icon, on the same squircle as an app's: a source is a publisher's shelf, and its icon is an app icon's shape
 * (redesign §4.2). It fills the box it is given, which is where its size comes from.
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
  // Nothing here lifts a blur, so a mature source's picture isn't asked for at all.
  const artwork =
    source.sensitive === true || source.iconHealthy === false || source.iconUrl === '' ? undefined : source.iconUrl
  const initial = [...source.name][0]?.toUpperCase() ?? ''

  return (
    <span data-slot='source-icon' data-size={size} className={cn(sourceIconVariants({ size }), props.className)}>
      {artwork === undefined ? null : (
        <Image
          data-slot='source-icon-image'
          src={artwork}
          alt=''
          fill
          sizes={SIZES[size]}
          unoptimized={!isOptimisableImage(artwork)}
          // As on `app-icon`: a retry before hydration is an address React did not render.
          suppressHydrationWarning
          className={cn('peer/art object-cover', BROKEN_IMAGE)}
        />
      )}
      {/* After the picture, which lies over it all the same, as `app-icon` explains. */}
      <span aria-hidden='true' data-slot='source-icon-fallback' className={fallbackVariants({ size })}>
        {initial}
      </span>
    </span>
  )
}
