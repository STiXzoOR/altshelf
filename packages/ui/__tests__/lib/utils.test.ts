import { describe, expect, it } from 'vitest'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * `cn` resolves Tailwind conflicts, and since ADR 0042 the type roles are Tailwind classes too: `text-title-3`
 * sets a font size, so it must win over a registry component's `text-sm` the way `text-lg` would. Without this
 * the two reach the DOM together and the stylesheet's order decides — and Tailwind emits a custom utility before
 * its core sizes, so the registry's size would win every time.
 */
describe('cn', () => {
  it('lets a type role replace a core size', () => {
    expect(cn('text-sm', 'text-title-3')).toBe('text-title-3')
    expect(cn('text-title-3', 'text-sm')).toBe('text-sm')
  })

  it('treats every role as a size, and a role as a size only', () => {
    for (const role of [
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
    ]) {
      expect(cn('text-xs', `text-${role}`)).toBe(`text-${role}`)
      expect(cn(`text-${role}`, 'text-primary')).toBe(`text-${role} text-primary`)
    }
  })

  it('still merges everything else', () => {
    expect(cn('rounded-xl px-3 py-2 h-9', 'h-8 rounded-sm p-1')).toBe('h-8 rounded-sm p-1')
  })
})
