import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CARRIERS } from '@altshelf/constants/test-support/catalog'
import { AvailableFrom } from '@/components/storefront/available-from'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** Every source that carries this app, on the canonical app page. */

const LABELS = { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

function renderList() {
  return render(
    <AvailableFrom
      carriers={CARRIERS}
      heading='Available from'
      installLabel='Get'
      canonicalLabel='Recommended'
      healthLabels={LABELS}
    />
  )
}

describe('available-from', () => {
  it('lists one row per source that carries the app', () => {
    const view = renderList()

    expect(view.container.querySelectorAll('[data-slot="available-from-row"]')).toHaveLength(CARRIERS.length)
  })

  it('marks the canonical source, so a reader knows which one the page is about', () => {
    renderList()

    expect(screen.getByText('Recommended')).toBeInTheDocument()
  })

  it('offers an install destination per source rather than one for the app', () => {
    // The same app from two sources is two different downloads. One button would have to pick, and picking
    // silently is how somebody installs a build they did not choose.
    renderList()

    const links = screen.getAllByRole('link', { name: /Get/ })

    expect(links).toHaveLength(CARRIERS.length)
    expect(links[0]).toHaveAttribute('href', CARRIERS[0]?.installHref)
  })

  it('names the section for a reader', () => {
    renderList()

    expect(screen.getByRole('heading', { name: 'Available from' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = renderList()
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
