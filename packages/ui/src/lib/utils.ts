import type { CnFunction } from 'cn'
import { createCn } from 'cn/config'

// Re-exported so consumers define variant maps without their own dependency on class-variance-authority.
export { cva, type VariantProps } from 'class-variance-authority'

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

// Annotated: with no file importing the bare `cn` package, the inferred type could only be named through its
// `dist` path, which `tsc` refuses as non-portable (TS2883).
export const cn: CnFunction = createCn({
  extend: { classGroups: { 'font-size': [{ text: TYPE_ROLES }] } }
})
