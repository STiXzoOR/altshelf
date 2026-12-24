import Image from 'next/image'
import type { StoreId } from '@altshelf/constants/catalog'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import type { StoreOption } from '@/modules/shell/store-options'

/**
 * A store as an app's icon: AltShelf's own mark for every store, and the store app's own for each of the rest.
 *
 * The pictures are the stores' own marks and belong to them. They are here only to name the app that will open.
 *
 * Under each is the site's glyph for that store on the key colour, which is what shows until the picture has come, and
 * when it does not: `deferred-images` marks a picture that failed.
 */
interface StoreIconProps {
  option: StoreOption
  size: 24 | 36
  className?: string | undefined
}

/** AltStore PAL and AltStore Classic have one icon. A new picture takes a new name: browsers keep these for a year. */
const PICTURES: Readonly<Record<StoreId, string>> = {
  pal: '/icons/stores/altstore.webp',
  classic: '/icons/stores/altstore.webp',
  sidestore: '/icons/stores/sidestore.webp',
  feather: '/icons/stores/feather.webp',
  livecontainer: '/icons/stores/livecontainer.webp'
}

/** The icon's ground, as `brandIconSvg` draws it. */
const GROUND = `linear-gradient(165deg, ${BRAND_PALETTE.default.groundTop.oklch}, ${BRAND_PALETTE.default.groundBottom.oklch})`

export function StoreIcon(props: StoreIconProps) {
  const store = props.option.value
  const box = { width: props.size, height: props.size }

  if (store === 'all') {
    return (
      <span
        data-slot='store-icon'
        aria-hidden='true'
        className={cn('grid shrink-0 place-items-center rounded-icon', props.className)}
        style={{ ...box, backgroundImage: GROUND }}
      >
        <LogoMark size={Math.round(props.size * 0.74)} tone='icon' />
      </span>
    )
  }

  return (
    <span
      data-slot='store-icon'
      aria-hidden='true'
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-icon bg-primary text-primary-foreground artwork-stroke',
        props.className
      )}
      style={box}
    >
      <Icon icon={props.option.icon} size={Math.round(props.size * 0.62)} strokeWidth={2} />
      <Image
        data-slot='store-icon-image'
        src={PICTURES[store]}
        alt=''
        width={props.size}
        height={props.size}
        // A few KB, served as it is.
        unoptimized
        // The script in the head marks a picture before React comes.
        suppressHydrationWarning
        className='absolute inset-0 size-full data-broken:invisible'
      />
    </span>
  )
}
