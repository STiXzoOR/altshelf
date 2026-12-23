import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import type { StoreOption } from '@/modules/shell/store-options'

/**
 * A store as an app's icon: AltShelf's own for every store, and the site's glyph for that store on the key colour for the
 * rest. It is not the store app's artwork, which no page has at hand without a read of its own.
 */
interface StoreIconProps {
  option: StoreOption
  size: 24 | 36
  className?: string | undefined
}

/** The icon's ground, as `brandIconSvg` draws it. */
const GROUND = `linear-gradient(165deg, ${BRAND_PALETTE.default.groundTop.oklch}, ${BRAND_PALETTE.default.groundBottom.oklch})`

export function StoreIcon(props: StoreIconProps) {
  const isEvery = props.option.value === 'all'

  return (
    <span
      data-slot='store-icon'
      aria-hidden='true'
      className={cn(
        'grid shrink-0 place-items-center rounded-icon',
        !isEvery && 'bg-primary text-primary-foreground',
        props.className
      )}
      style={{ width: props.size, height: props.size, ...(isEvery ? { backgroundImage: GROUND } : {}) }}
    >
      {isEvery ? (
        <LogoMark size={Math.round(props.size * 0.74)} tone='icon' />
      ) : (
        <Icon icon={props.option.icon} size={Math.round(props.size * 0.62)} strokeWidth={2} />
      )}
    </span>
  )
}
