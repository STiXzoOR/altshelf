import type { ComponentProps } from 'react'
import { markPaths, type MarkVariant } from '@altshelf/ui/brand/mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { cn } from '@altshelf/ui/lib/utils'

/** Spec §8: below this many pixels the full mark's shelves are too thin to see. */
const FULL_FROM = 60

type PathPaint = Pick<ComponentProps<'path'>, 'className' | 'fill'>

interface TonePaint {
  frame: PathPaint
  tiles: PathPaint
}

const TONES = {
  key: { frame: { className: 'fill-primary' }, tiles: { className: 'fill-primary' } },
  icon: { frame: { fill: BRAND_PALETTE.default.frame.hex }, tiles: { fill: BRAND_PALETTE.default.tiles.hex } },
  mono: { frame: { className: 'fill-current' }, tiles: { className: 'fill-current' } }
} satisfies Record<string, TonePaint>

interface LogoMarkProps {
  size: number
  /** The small mark below 60 pixels and the full one from there, unless named. */
  variant?: MarkVariant
  tone?: keyof typeof TONES
  /** The mark's name, for where no words beside it say it. Without one it is decoration. */
  title?: string
  className?: string
}

/** The cabinet on its own, without the icon's ground. */
export function LogoMark(props: LogoMarkProps) {
  const variant = props.variant ?? (props.size < FULL_FROM ? 'small' : 'full')
  const paths = markPaths(variant)
  const paint = TONES[props.tone ?? 'key']
  const naming = props.title === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': props.title }

  return (
    <svg
      data-slot='logo-mark'
      data-variant={variant}
      viewBox={paths.viewBox}
      width={props.size}
      height={props.size}
      className={cn('shrink-0', props.className)}
      {...naming}
    >
      <path data-slot='logo-mark-frame' d={paths.frame} fillRule='evenodd' {...paint.frame} />
      <path data-slot='logo-mark-tiles' d={paths.tiles} {...paint.tiles} />
    </svg>
  )
}
