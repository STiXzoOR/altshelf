import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { Screenshots } from '@/components/storefront/screenshots'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * Replaces about twenty-five lines of hand-written tablist keyboard handling with Base UI `Tabs`. The arrow keys
 * and Home/End come with the primitive; the Astro version supported none of them.
 */

const SHOTS = DELTA.app.screenshots ?? []
const ONE_DEVICE = SHOTS.filter((shot) => shot.device === 'iphone')

const LABELS = { iphone: 'iPhone', ipad: 'iPad' }

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

function renderShots(shots = SHOTS) {
  return render(
    <Screenshots screenshots={shots} appName='Delta' label='Screenshots' deviceLabels={LABELS} closeLabel='Close' />
  )
}

describe('screenshots', () => {
  it('offers a tab per device family when the publisher shipped both', () => {
    renderShots()

    expect(screen.getByRole('tab', { name: 'iPhone' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'iPad' })).toBeInTheDocument()
  })

  it('offers no tablist at all when there is only one family', () => {
    // A tablist with one tab is a control that chooses between one thing.
    renderShots(ONE_DEVICE)

    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.getAllByRole('img')).toHaveLength(ONE_DEVICE.length)
  })

  it('moves between tabs with the arrow keys, which the original could not', async () => {
    renderShots()
    await userEvent.click(screen.getByRole('tab', { name: 'iPhone' }))
    await userEvent.keyboard('{ArrowRight}')

    expect(screen.getByRole('tab', { name: 'iPad' })).toHaveFocus()
  })

  it('describes each shot rather than leaving a reader a row of blank images', () => {
    renderShots(ONE_DEVICE)

    expect(screen.getByAltText('Delta iPhone screenshot 1')).toBeInTheDocument()
    expect(screen.getByAltText('Delta iPhone screenshot 2')).toBeInTheDocument()
  })

  it('declares the width every shot will be painted at', () => {
    const view = renderShots(ONE_DEVICE)

    for (const image of view.container.querySelectorAll('img')) {
      expect(image).toHaveAttribute('sizes')
    }
  })

  it('opens the one that was pressed', async () => {
    renderShots(ONE_DEVICE)
    await userEvent.click(screen.getByRole('button', { name: 'Delta iPhone screenshot 2' }))

    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Delta iPhone screenshot 2')
  })

  it('renders nothing at all when the publisher shipped none', () => {
    const view = renderShots([])

    expect(view.container).toBeEmptyDOMElement()
  })

  it('has no axe violations', async () => {
    const view = renderShots()
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** Milestone 4b (§19.3): the App Store's sizes, and the device line under the strip. */
describe('screenshots at the App Store’s sizes', () => {
  it('fixes the strip’s height and lets each shot keep its own width, as the App Store does', () => {
    // apps.apple.com sizes every screenshot in a strip to one height — 563px at 1440 — and a landscape shot is
    // simply wider. Sized by width, a landscape shot became a short tile beside tall ones.
    const view = renderShots(ONE_DEVICE)
    const tile = view.container.querySelector('[data-slot="screenshot"]')

    // apps.apple.com at 1440: 260 × 563 for a portrait shot, rounded at 17; the phone keeps 312.
    expect(tile).toHaveClass('h-78', 'lg:h-140.75', 'w-auto')
    expect(tile).not.toHaveClass('w-36', 'lg:w-64', 'lg:h-136')
    expect(tile?.querySelector('img')).toHaveClass('h-full', 'w-auto', 'rounded-xl', 'artwork-stroke')
    expect(tile?.querySelector('img')).not.toHaveClass('lg:rounded-2xl', 'ring-1')
  })

  it('holds a portrait shot’s width for an image that has not loaded, and never grows past the column', () => {
    // A lazy image has no width until it loads, and a tile sized by its image would be two pixels wide — the strip
    // lost its length and the shots past the fold never scrolled into view to load. A landscape shot at the strip's
    // height would be wider than the column; it is clipped at the column instead.
    const view = renderShots(ONE_DEVICE)
    const tile = view.container.querySelector('[data-slot="screenshot"]')

    expect(tile).toHaveClass('min-w-32', 'lg:min-w-65', 'max-w-full', 'bg-muted')
    expect(tile).not.toHaveClass('lg:min-w-60')
    expect(tile?.querySelector('img')).toHaveClass('max-w-full', 'object-cover')
  })

  it('names the devices under the strip, as the App Store does', () => {
    const both = renderShots()
    expect(both.container.querySelector('[data-slot="screenshots-devices"]')).toHaveTextContent('iPhone, iPad')
    both.unmount()

    const one = renderShots(ONE_DEVICE)
    expect(one.container.querySelector('[data-slot="screenshots-devices"]')).toHaveTextContent('iPhone')
    expect(one.container.querySelector('[data-slot="screenshots-devices"]')).not.toHaveTextContent('iPad')
  })

  it('draws the device line as the App Store does: body size in the secondary label over a hairline, 15px under the strip', () => {
    const view = renderShots(ONE_DEVICE)
    const line = view.container.querySelector('[data-slot="screenshots-devices"]')

    expect(line).toHaveClass('mt-3.75', 'pb-2.5', 'border-b', 'border-border', 'text-body', 'text-muted-foreground')
    expect(line).not.toHaveClass('text-sm', 'border-border/60')
  })
})
