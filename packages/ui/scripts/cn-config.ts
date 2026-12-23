/**
 * What `cn` is told beyond Tailwind's own classes.
 *
 * It is read when the merge tables are compiled and not by a page, so it lives with the scripts. After a change here,
 * run `pnpm --filter @altshelf/ui cn:build`.
 */
import type { createCn } from 'cn/config'

type CnConfig = NonNullable<Parameters<typeof createCn<'material' | 'bleed' | 'flood'>>[0]>

/**
 * The type roles of spec §20.4, as font sizes.
 *
 * `cn` knows Tailwind's own `text-sm` is a size and `text-primary` a colour, and resolves a conflict between two
 * sizes by keeping the last. It cannot know that `text-title-3` is a size unless told, and Tailwind emits a custom
 * utility before its core sizes, so a registry component's `text-sm` would beat the role in the cascade every
 * time. Naming the eleven here is what lets a component say `text-title-3` and mean it.
 */
const TYPE_ROLES = [
  'header',
  'large-title',
  'title-1',
  'title-2',
  'title-3',
  'headline',
  'body',
  'callout',
  'subhead',
  'footnote',
  'caption'
]

/** The six materials of redesign §4.2. A surface is made of one, so the last one written replaces the others. */
const MATERIALS = ['glass', 'glass-thick', 'bar', 'clear', 'tinted', 'thumb']

/** What `bleed` and `flood` both set: the margin and the padding along a line, by either side's name. */
const INLINE_SPACING = ['mx', 'ms', 'me', 'ml', 'mr', 'px', 'ps', 'pe', 'pl', 'pr'] as const

/** `bleed` sets the scroll padding as well, so a strip comes to rest in line with the content. */
const INLINE_SCROLL_PADDING = ['scroll-px', 'scroll-ps', 'scroll-pe', 'scroll-pl', 'scroll-pr'] as const

const CN_CONFIG: CnConfig = {
  extend: {
    classGroups: {
      'font-size': [{ text: TYPE_ROLES }],
      material: [{ material: MATERIALS }],
      bleed: ['bleed'],
      flood: ['flood']
    },
    conflictingClassGroups: {
      // A material's depth is a shadow. A ring is not: the two paint together.
      material: ['shadow'],
      bleed: [...INLINE_SPACING, ...INLINE_SCROLL_PADDING, 'flood'],
      flood: [...INLINE_SPACING, 'bleed']
    }
  }
}

export default CN_CONFIG
