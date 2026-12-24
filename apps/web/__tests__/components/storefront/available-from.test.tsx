import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CARRIERS, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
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
      labelWords={LABEL_WORDS}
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

  it("labels each source's own copy, and not the app's", () => {
    const view = render(
      <AvailableFrom
        carriers={CARRIERS.map((carrier, index) => ({
          ...carrier,
          labels: index === 0 ? [] : (['tweaked', 'patreon'] as const)
        }))}
        heading='Available from'
        installLabel='Get'
        canonicalLabel='Recommended'
        healthLabels={LABELS}
        labelWords={LABEL_WORDS}
      />
    )
    const rows = view.container.querySelectorAll('[data-slot="available-from-row"]')

    expect(rows[0]?.querySelector('[data-slot="lockup-labels"]')).toBeNull()
    expect(
      [...(rows[1]?.querySelectorAll('[data-slot="lockup-label"]') ?? [])].map((label) => label.textContent)
    ).toEqual(['Tweaked build', 'Patreon'])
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

  /** Milestone 4b (§19.6): the carrier's name goes to its page, and Get is that carrier's own install sheet. */
  describe('with an install sheet per carrier', () => {
    it('links the source’s name to that carrier’s page for the app', () => {
      renderList()

      expect(screen.getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', CARRIERS[0]?.installHref)
    })

    it('renders the install control the page builds for each carrier, in place of the link', () => {
      render(
        <AvailableFrom
          carriers={CARRIERS}
          heading='Available from'
          installLabel='Get'
          canonicalLabel='Recommended'
          healthLabels={LABELS}
          labelWords={LABEL_WORDS}
          installFor={(carrier) => <button type='button'>{`Get from ${carrier.source.name}`}</button>}
        />
      )

      expect(screen.getByRole('button', { name: 'Get from STiX Apps' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Get from Fringe Repo' })).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: /^Get/ })).toBeNull()
    })

    it('is dressed as the lockup is: the 48px mark, the hairline, the version and the health', () => {
      const view = renderList()
      const row = view.container.querySelector('[data-slot="available-from-row"]')

      expect(row?.querySelector('[data-slot="item-media"]')).toHaveClass('size-12')
      // Flat, with a hairline, as the iOS App Store lists rows; the grouped card was AltStore's.
      expect(row).not.toHaveClass('bg-card')
      // `border-0` before `border-b`: the primitive draws a border on every side, and colouring it would box the row.
      expect(row).toHaveClass('rounded-none', 'border-0', 'border-b-[0.5px]')
      expect(row?.querySelector('[data-slot="available-from-name"]')).toHaveClass('text-title-3', 'font-semibold')
      expect(row).toHaveTextContent('1.7.1')
      expect(row?.querySelector('[data-slot="health-dot"]')).not.toBeNull()
    })
  })
})
