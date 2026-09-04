import Image from 'next/image'
import type { AppView } from '@altshelf/constants/catalog'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'
import { Sensitive } from '@/components/storefront/sensitive'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * An app's artwork, with the two fallbacks §7.5 requires.
 *
 * The tile is the layer underneath rather than a state: the initial is always in the tree and the artwork is
 * painted over it. Artwork that fails to load leaves an empty image — `alt` is empty, so browsers draw nothing for
 * it — and the tile shows through. No JavaScript decides that, which is why this is a server component and why it
 * behaves the same before hydration as after.
 *
 * A URL the indexer has already marked unreachable renders no image element at all. A failed request per row is a
 * failed request per row, on every visit, for a URL we already know is dead.
 *
 * `next/image` owns the rest: lazy loading, the `sizes` hint, the blur placeholder from `apps.icon_blur`, and the
 * AVIF/WebP transform where the host is one the registry knows. Anywhere else it passes the file through
 * untouched rather than throwing, because a publisher may serve artwork from a CDN their feed does not name.
 */
const appIconVariants = cva(
  'relative grid shrink-0 place-items-center overflow-hidden bg-muted ring-1 ring-border/50',
  {
    variants: {
      size: {
        row: 'size-14 rounded-xl lg:size-16',
        card: 'size-12 rounded-xl',
        hero: 'size-24 rounded-3xl'
      }
    },
    defaultVariants: { size: 'row' }
  }
)

/** What each size is actually painted at, so a phone never downloads a desktop asset. */
const SIZES = { row: '(min-width: 64rem) 64px, 56px', card: '48px', hero: '96px' } as const

interface AppIconProps extends VariantProps<typeof appIconVariants> {
  app: AppView
  /** Name the icon for the cross-page view transition. One row per page may. */
  morph?: boolean
  /**
   * What the control that lifts the blur is called, for an app from a flagged source.
   *
   * An English default beside the component, per `docs/patterns/localisation.md`: it names a control this
   * component owns, and a page that knows the locale passes the reader's words.
   */
  revealLabel?: string
  className?: string | undefined
}

/** A view-transition name has to be a CSS identifier, and a bundle identifier is full of dots. */
function transitionName(bundleId: string): string {
  return `icon-${bundleId.replaceAll(/[^a-zA-Z0-9-]/g, '-')}`
}

/** The default the reveal control carries when a caller has not given it words. */
const REVEAL_LABEL = 'Show this artwork'

export function AppIcon(props: AppIconProps) {
  const app = props.app
  const size = props.size ?? 'row'
  // Narrowed to a value rather than a boolean, so the element below needs no non-null assertion.
  const artwork = app.iconHealthy === false || app.iconUrl === '' ? undefined : app.iconUrl
  // Built rather than passed inline: `exactOptionalPropertyTypes` refuses an explicit `undefined` here, and the
  // placeholder is genuinely absent for an app the indexer has not measured yet.
  const placeholder = app.iconBlur === undefined ? {} : { placeholder: 'blur' as const, blurDataURL: app.iconBlur }

  const tile = (
    <span
      data-slot='app-icon'
      style={props.morph === true ? { viewTransitionName: transitionName(app.bundleId) } : undefined}
      className={cn(appIconVariants({ size }), props.className)}
    >
      {/* The name is beside it, so a reader told "D Delta" has been told the same thing twice. */}
      <span aria-hidden='true' data-slot='app-icon-fallback' className='text-xl font-semibold text-muted-foreground'>
        {[...app.name][0]?.toUpperCase()}
      </span>
      {artwork === undefined ? null : (
        <Image
          data-slot='app-icon-image'
          src={artwork}
          alt=''
          fill
          sizes={SIZES[size]}
          unoptimized={!isOptimisableImage(artwork)}
          {...placeholder}
          className='object-cover'
        />
      )}
    </span>
  )

  // §9: artwork from a source a reviewer flagged is blurred wherever it appears, and the blur comes from the
  // document rather than from JavaScript, so it is right before hydration as well as after.
  return app.sensitive === true ? <Sensitive revealLabel={props.revealLabel ?? REVEAL_LABEL}>{tile}</Sensitive> : tile
}
