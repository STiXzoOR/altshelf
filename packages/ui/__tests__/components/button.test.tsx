import { describe, expect, it } from 'vitest'
import { buttonVariants } from '@altshelf/ui/components/button'

/**
 * The App Store's pill (spec §20.6), as `buttonVariants` draws it.
 *
 * `apps.apple.com`'s `.get-button` is the one control the storefront presses most, and its four variants are the
 * whole vocabulary of a pill on a page, on a card and on artwork. The class strings are asserted rather than a
 * render, because what the pill *is* — which ground, which alphas, which transition — is decided here and read by
 * every storefront component through `buttonVariants`.
 */

const classes = (options: Parameters<typeof buttonVariants>[0]): string[] => buttonVariants(options).split(/\s+/)

describe('the pill', () => {
  it('is the key colour as words on six per cent of itself, ten under the pointer, seven pressed', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of [
      'rounded-full',
      'text-primary',
      'font-bold',
      'bg-primary/6',
      'hover:bg-primary/10',
      'active:bg-primary/7'
    ]) {
      expect(pill).toContain(expected)
    }
  })

  it('multiplies the alphas by a third in dark, as apps.apple.com does', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['dark:bg-primary/8', 'dark:hover:bg-primary/13', 'dark:active:bg-primary/9']) {
      expect(pill).toContain(expected)
    }
  })

  it("is 32px tall at 7 × 16 with the App Store's 13px bold from sm, and iOS's 28px with 15px below", () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['h-8', 'px-4', 'text-headline']) {
      expect(pill).toContain(expected)
    }
  })

  it('is set in sentence case at every width, as the web pill is', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    expect(pill).not.toContain('uppercase')
    expect(pill).not.toContain('sm:normal-case')
  })

  it('changes only its ground, in 150ms, and 200 under the pointer', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['transition-[background-color]', 'duration-150', 'hover:duration-200', 'ease-out']) {
      expect(pill).toContain(expected)
    }
  })

  it('has a small size for the chart card', () => {
    const small = classes({ variant: 'pill', size: 'pill-sm' })

    // The charts dump, 2026-09-06: 11 / 14 bold at 7 × 16, 28 tall.
    for (const expected of ['h-7', 'px-4', 'text-subhead', 'font-bold']) {
      expect(small).toContain(expected)
    }
  })
})

describe('the other three App Store pills', () => {
  it('filled is the key colour under white, three per cent darker under the pointer, six pressed', () => {
    const filled = classes({ variant: 'filled', size: 'pill' })

    for (const expected of [
      'rounded-full',
      'bg-primary',
      'text-primary-foreground',
      'hover:bg-[color-mix(in_srgb,var(--primary),black_3%)]',
      'active:bg-[color-mix(in_srgb,var(--primary),black_6%)]'
    ]) {
      expect(filled).toContain(expected)
    }
  })

  it('glass is white at a quarter on the App Store material, for artwork', () => {
    const glass = classes({ variant: 'glass', size: 'pill' })

    for (const expected of [
      'rounded-full',
      'bg-white/25',
      'text-white',
      'backdrop-material',
      'hover:bg-white/15',
      'active:bg-white/20'
    ]) {
      expect(glass).toContain(expected)
    }
  })

  it('dark is black at a quarter, for light artwork', () => {
    const dark = classes({ variant: 'dark', size: 'pill' })

    for (const expected of ['rounded-full', 'bg-black/25', 'text-white', 'hover:bg-black/33', 'active:bg-black/25']) {
      expect(dark).toContain(expected)
    }
  })
})

describe('what no button does any more', () => {
  it('translates nothing on press — the App Store presses are a darker ground', () => {
    for (const variant of ['default', 'outline', 'pill', 'filled', 'glass', 'dark'] as const) {
      expect(buttonVariants({ variant })).not.toContain('translate-y-px')
    }
  })

  it('has no tint outline: nothing draws it', () => {
    // @ts-expect-error — the variant is gone
    expect(buttonVariants({ variant: 'tint-outline' })).not.toContain('border-tint-foreground/40')
  })
})
