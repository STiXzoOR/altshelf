import Image from 'next/image'
import type { AppView } from '@altshelf/constants/catalog'
import { cn, cva, type VariantProps } from '@altshelf/ui/lib/utils'
import { DeferredImage } from '@/components/storefront/deferred-image'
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
/**
 * The corner is `rounded-icon` at every size — the iOS mask ratio (ADR 0040) — because a radius from the length
 * scale is the right corner at one size and the wrong one at every other. The sizes are 64 under a page's title, 56 in
 * a list, 48 in a card, and the header's at 128, 160 and 194.
 *
 * Chrome paints a broken-image glyph over a decorative image that fails and WebKit a question mark, and the tile
 * under it has to show through both. `deferred-images` marks such an image `data-broken` — after one retry with
 * the file as published, for one the optimiser refused — and this hides it, so the initial is what a reader sees.
 * Hidden by `visibility`, not `display`: `next/image` warns in development about a `fill` image with no height.
 */
const BROKEN_IMAGE = 'data-broken:invisible'

// `.app-icon`: the iOS mask, and apps.apple.com's 0.5px inset stroke so a white icon has an edge on a white card.
const appIconVariants = cva(
  'relative grid shrink-0 place-items-center overflow-hidden rounded-icon bg-muted artwork-stroke',
  {
    variants: {
      size: {
        // 64px at every size: the iOS App Store's lockup and apps.apple.com's agree on it.
        row: 'size-16',
        list: 'size-14',
        card: 'size-12',
        // On the hero's tint a muted tile with a grey letter read as a broken image; the monogram sits on a
        // translucent white over the colour, as a source's mark does there.
        hero: 'size-32 bg-tint-foreground/20 tablet:size-40 desktop:size-48.5',
        tile: 'size-16',
        // The chart card's icon is two fifths of the card's content, so the box is the card's and the tile fills it.
        chart: 'size-full'
      }
    },
    defaultVariants: { size: 'row' }
  }
)

/** What each size is actually painted at, so a phone never downloads a desktop asset. */
const SIZES = {
  row: '64px',
  list: '56px',
  card: '48px',
  hero: '(min-width: 1000px) 194px, 128px',
  tile: '64px',
  // 45 on a phone, 82 on a tablet, 61 at 1440: the optimiser's 96 covers the largest.
  chart: '96px'
} as const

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
  const initial = [...app.name][0]?.toUpperCase() ?? ''
  // Built rather than passed inline: `exactOptionalPropertyTypes` refuses an explicit `undefined` here, and the
  // placeholder is genuinely absent for an app the indexer has not measured yet.
  const placeholder = app.iconBlur === undefined ? {} : { placeholder: 'blur' as const, blurDataURL: app.iconBlur }

  const tile = (
    <span
      data-slot='app-icon'
      data-size={size}
      style={
        // Not a blurred one: the browser draws what has a name apart from what is around it, and the blur is around it.
        props.morph === true && app.sensitive !== true
          ? { viewTransitionName: transitionName(app.bundleId), viewTransitionClass: 'app-icon' }
          : undefined
      }
      className={cn('group/icon', appIconVariants({ size }), props.className)}
    >
      {/* The name is beside it, so a reader told "D Delta" has been told the same thing twice. */}
      <span
        aria-hidden='true'
        data-slot='app-icon-fallback'
        className='text-xl font-semibold text-muted-foreground group-data-[size=hero]/icon:text-4xl group-data-[size=hero]/icon:text-tint-foreground'
      >
        {initial}
      </span>
      {artwork === undefined ? null : isOptimisableImage(artwork) ? (
        <Image
          data-slot='app-icon-image'
          src={artwork}
          alt=''
          fill
          sizes={SIZES[size]}
          {...placeholder}
          // `deferred-images` may retry a failed icon with the file as published before the streamed tree around
          // it has hydrated, and React would then find an address it did not render.
          suppressHydrationWarning
          className={cn('object-cover', BROKEN_IMAGE)}
        />
      ) : (
        // A host the optimiser cannot reach serves the file as published — a megabyte for a 64px tile from some
        // feeds — so it loads only when the tile is near the viewport rather than anywhere on a long page.
        <DeferredImage
          slot='app-icon-image'
          src={artwork}
          alt=''
          className={cn('absolute inset-0 size-full object-cover', BROKEN_IMAGE)}
        />
      )}
    </span>
  )

  // §9: artwork from a source a reviewer flagged is blurred wherever it appears, and the blur comes from the
  // document rather than from JavaScript, so it is right before hydration as well as after.
  return app.sensitive === true ? <Sensitive revealLabel={props.revealLabel ?? REVEAL_LABEL}>{tile}</Sensitive> : tile
}
