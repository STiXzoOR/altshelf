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
