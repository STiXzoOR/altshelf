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

  const MATERIALS = [
    'material-glass',
    'material-glass-thick',
    'material-bar',
    'material-clear',
    'material-tinted',
    'material-thumb'
  ]

  for (const first of MATERIALS) {
    for (const second of MATERIALS.filter((material) => material !== first)) {
      it(`keeps ${second} alone after ${first}`, () => {
        // Together, the one with more declarations sorts first and loses, whichever was written last.
        expect(cn(first, second)).toBe(second)
      })
    }
  }

  for (const material of MATERIALS) {
    it(`lets ${material} replace a shadow, and a later shadow replace its depth`, () => {
      // Both are written to `--tw-shadow`. Tailwind sorts its own `shadow-*` after the material, so an earlier one would win.
      expect(cn('shadow-lg', material)).toBe(material)
      expect(cn(material, 'shadow-none')).toBe(`${material} shadow-none`)
    })

    it(`keeps a ring beside ${material}, on either side`, () => {
      expect(cn('focus-visible:ring-3 ring-2', material)).toBe(`focus-visible:ring-3 ring-2 ${material}`)
      expect(cn(material, 'ring-2')).toBe(`${material} ring-2`)
    })
  }

  it('leaves what a material does not decide', () => {
    expect(cn('rounded-full p-1 text-sm', 'material-glass')).toBe('rounded-full p-1 text-sm material-glass')
  })

  for (const [before, after] of [
    ['-mx-6.25', 'bleed'],
    ['ms-2 me-2', 'bleed'],
    ['px-6.25', 'bleed'],
    ['ps-2 pe-2', 'bleed'],
    ['scroll-px-6.25', 'bleed'],
    ['scroll-ps-2 scroll-pe-2', 'bleed'],
    ['flood', 'bleed'],
    ['-mx-6.25', 'flood'],
    ['ml-2 mr-2', 'flood'],
    ['px-6.25', 'flood'],
    ['pl-2 pr-2', 'flood'],
    ['bleed', 'flood']
  ] as const) {
    it(`lets ${after} replace ${before}`, () => {
      expect(cn(before, after)).toBe(after)
    })
  }

  it('lets bleed replace the whole of a strip’s own bleed, and nothing up or down', () => {
    expect(cn('-mx-6.25 -my-3.75 px-6.25 py-3.75 scroll-px-6.25', 'bleed')).toBe('-my-3.75 py-3.75 bleed')
  })

  it('leaves flood’s scroll padding alone, which it does not set', () => {
    expect(cn('scroll-px-4', 'flood')).toBe('scroll-px-4 flood')
  })

  it('keeps a side written after bleed or flood, which adjusts one part of it', () => {
    // Tailwind sorts its own `px-*` after both, so the later class wins its part and the rest stands.
    expect(cn('bleed', 'px-4')).toBe('bleed px-4')
    expect(cn('flood', 'px-4')).toBe('flood px-4')
  })

  it('still merges everything else', () => {
    expect(cn('rounded-xl px-3 py-2 h-9', 'h-8 rounded-sm p-1')).toBe('h-8 rounded-sm p-1')
  })
})
