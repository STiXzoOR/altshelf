import { ShieldCheckIcon } from '@hugeicons/core-free-icons'
import type { Trust } from '@altshelf/constants/catalog'
import { Badge } from '@altshelf/ui/components/badge'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * A reviewer's judgement about who publishes a source, in one word.
 *
 * The word is the signal and the colour reinforces it. A badge that distinguishes "official" from "unverified"
 * only by hue tells nothing to a screen reader and nothing to a reader who cannot separate the two.
 *
 * An unknown level renders nothing rather than an empty badge, because an empty badge is a visual claim that
 * something was checked.
 */
/** The two a publisher's own work or the maintainers stand behind are in the key colour; the other two are quiet. */
const VARIANT = {
  official: 'trust',
  developer: 'trust',
  community: 'label',
  unverified: 'label'
} as const

export interface TrustLabels {
  official: string
  developer: string
  community: string
  unverified: string
}

interface TrustBadgeProps {
  trust: Trust
  /** What each level is called, in the caller's words. */
  labels: TrustLabels
  className?: string | undefined
}

export function TrustBadge(props: TrustBadgeProps) {
  const label = props.labels[props.trust]
  if (label === undefined) {
    return null
  }

  return (
    <Badge data-slot='trust-badge' data-trust={props.trust} variant={VARIANT[props.trust]} className={props.className}>
      {label}
    </Badge>
  )
}

interface OfficialMarkProps {
  /** "Official", in the caller's words. */
  label: string
  className?: string | undefined
}

/** The mark after an official source's name, where there is no room for the word. */
export function OfficialMark(props: OfficialMarkProps) {
  return (
    <span
      data-slot='official-mark'
      role='img'
      aria-label={props.label}
      className={cn('inline-flex shrink-0 align-[-0.125em] text-primary', props.className)}
    >
      <Icon icon={ShieldCheckIcon} size={15} strokeWidth={2.2} />
    </span>
  )
}
