import { HeroFrame, type HeroFrameProps } from '@/components/storefront/hero-frame'
import { fourCornerGradient } from '@/lib/four-corner'
import { headerTop } from '@/lib/page-top'
import { tintPair, tintStyle } from '@/lib/tint'

/**
 * The product header (redesign §4.3, recipe C): an app's or a source's icon blurred into a field of its own colours,
 * shaded so white words read on any of them, with the icon in front. Nothing blurred lies around the words: a glow
 * behind the icon would reach over the name.
 *
 * It fills the top of the screen: under the clock on a phone, under the floating bar on an iPad, and under the floating
 * sidebar on a desktop, where its words keep clear of it.
 *
 * The layers come first in the document and the content after them, and nothing around the content has a `z-index`, an
 * opacity or a filter. Any of those would be the root the clear-glass buttons frost, and they would frost nothing.
 *
 * Mature artwork paints nothing here. The icon in front carries its own blur and the control that lifts it.
 */
interface HeroProps extends Omit<HeroFrameProps, 'tint' | 'corners' | 'top'> {
  /** The publisher's colour, as canonical oklch: the ground until the field has loaded, and where there is none. */
  tint?: string | undefined
  /** A source's apps' colours, laid over the field from its corners. */
  colours?: readonly string[] | undefined
}

export function Hero({ tint, colours, ...props }: HeroProps) {
  const hasArt = props.sensitive !== true && props.art !== undefined
  // Each darkened until white reads on it, as on a category's tile: a source's words lie on these.
  const shaded = (colours ?? []).flatMap((colour) => tintPair(colour)?.tint ?? [])

  return (
    <HeroFrame
      {...props}
      tint={tintStyle(tint)}
      corners={fourCornerGradient(shaded)}
      top={headerTop({ tint, hasArt, colours: shaded })}
    />
  )
}
