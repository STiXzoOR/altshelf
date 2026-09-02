import type { IconSvgElement } from '@hugeicons/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@altshelf/ui/lib/utils'

interface IconProps {
  icon: IconSvgElement
  size?: number
  strokeWidth?: number
  className?: string
}

/** Every icon on AltShelf is a Hugeicon; decorative by default, so label the control, not the glyph. */
export function Icon({ icon, size = 20, strokeWidth = 1.5, className }: IconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden='true'
      className={cn('shrink-0', className)}
    />
  )
}
