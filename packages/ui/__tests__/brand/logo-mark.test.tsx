import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { markPaths } from '@altshelf/ui/brand/mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'

/** The rendered mark and its two paths. */
function mark(props: ComponentProps<typeof LogoMark>) {
  const container = render(<LogoMark {...props} />).container
  return {
    svg: container.querySelector('[data-slot="logo-mark"]'),
    frame: container.querySelector('[data-slot="logo-mark-frame"]'),
    tiles: container.querySelector('[data-slot="logo-mark-tiles"]')
  }
}

describe('the shape', () => {
  it('is the small mark below 60 pixels, at the size asked for', () => {
    const drawn = mark({ size: 28 })

    expect(drawn.svg).toHaveAttribute('width', '28')
    expect(drawn.svg).toHaveAttribute('height', '28')
    expect(drawn.svg).toHaveAttribute('viewBox', '0 0 100 100')
    expect(drawn.frame).toHaveAttribute('d', markPaths('small').frame)
    expect(drawn.tiles).toHaveAttribute('d', markPaths('small').tiles)
  })

  it.each([60, 96])('is the full mark at %i pixels', (size) => {
    expect(mark({ size }).frame).toHaveAttribute('d', markPaths('full').frame)
  })

  it('is the one asked for, whatever the size', () => {
    expect(mark({ size: 28, variant: 'full' }).frame).toHaveAttribute('d', markPaths('full').frame)
  })

  it('says which it is, because its paths do not', () => {
    expect(mark({ size: 28 }).svg).toHaveAttribute('data-variant', 'small')
    expect(mark({ size: 96 }).svg).toHaveAttribute('data-variant', 'full')
  })

  it('leaves the cabinet open, so the shelves show', () => {
    expect(mark({ size: 28 }).frame).toHaveAttribute('fill-rule', 'evenodd')
  })
})

describe('the tone', () => {
  it('is the key colour unless told otherwise', () => {
    const drawn = mark({ size: 28 })

    expect(drawn.frame).toHaveClass('fill-primary')
    expect(drawn.tiles).toHaveClass('fill-primary')
  })

  it('paints both paths in the key colour', () => {
    const drawn = mark({ size: 28, tone: 'key' })

    expect(drawn.frame).toHaveClass('fill-primary')
    expect(drawn.tiles).toHaveClass('fill-primary')
  })

  it('paints the icon’s own two colours', () => {
    const drawn = mark({ size: 28, tone: 'icon' })

    expect(drawn.frame).toHaveAttribute('fill', BRAND_PALETTE.default.frame.hex)
    expect(drawn.tiles).toHaveAttribute('fill', BRAND_PALETTE.default.tiles.hex)
  })

  it('takes the colour of the words around it', () => {
    const drawn = mark({ size: 28, tone: 'mono' })

    expect(drawn.frame).toHaveClass('fill-current')
    expect(drawn.tiles).toHaveClass('fill-current')
  })
})

describe('the name', () => {
  it('is said when the mark stands alone', () => {
    const drawn = mark({ size: 28, title: 'AltShelf' })

    expect(screen.getByRole('img', { name: 'AltShelf' })).toBe(drawn.svg)
    expect(drawn.svg).not.toHaveAttribute('aria-hidden')
  })

  it('is left out when words beside it already say it', () => {
    const drawn = mark({ size: 28 })

    expect(drawn.svg).toHaveAttribute('aria-hidden', 'true')
    expect(drawn.svg).not.toHaveAttribute('role')
  })
})

it('keeps the caller’s class', () => {
  expect(mark({ size: 28, className: 'mr-2' }).svg).toHaveClass('mr-2')
})
