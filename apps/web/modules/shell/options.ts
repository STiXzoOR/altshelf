import type { IconSvgElement } from '@hugeicons/react'

/** One of a few things a reader chooses between, whichever control offers it. */
export interface SegmentedOption<Value extends string> {
  value: Value
  label: string
  icon?: IconSvgElement
}
