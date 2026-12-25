import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { CarrierView } from '@altshelf/constants/catalog'
import { CARRIERS, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { AvailableFrom } from '@/components/storefront/available-from'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** Every source that carries this app: the recommended one on the page, and all of them in a dialog. */

const WORDS = {
  heading: 'Available from',
  recommended: 'Recommended',
  others: 'Listed in 1 other source',
  title: 'Delta is in 2 sources',
  description: 'Get uses the recommended one.',
  why: 'Labels describe each source’s copy.',
  close: 'Close'
}
const TRUST = { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' }
const HEALTH = { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

const show = (carriers: readonly CarrierView[] = CARRIERS) =>
  render(
    <AvailableFrom
      carriers={carriers}
      words={WORDS}
      trustLabels={TRUST}
      healthLabels={HEALTH}
      labelWords={LABEL_WORDS}
      versionLabel={(version) => `Version ${version}`}
      installFor={(carrier) => <button type='button'>{`Get from ${carrier.source.name}`}</button>}
    />
  )

const openAll = async (): Promise<HTMLElement> => {
  await userEvent.click(screen.getByRole('button', { name: 'Listed in 1 other source' }))
  return await screen.findByRole('dialog', { name: 'Delta is in 2 sources' })
}

describe('available-from', () => {
  it('shows the recommended copy on the page, whichever place it has in the list', () => {
    show(CARRIERS.toReversed())
    const region = screen.getByRole('region', { name: 'Available from' })

    expect(region.querySelectorAll('[data-slot="available-from-row"]')).toHaveLength(1)
    expect(within(region).getByText('Recommended')).toBeInTheDocument()
    expect(within(region).getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', CARRIERS[0]?.installHref)
    expect(within(region).getByRole('button', { name: 'Get from STiX Apps' })).toBeInTheDocument()
    expect(region).toHaveTextContent('Developer · Version 1.7.1')
  })

  it('opens every one of them in a dialog, each with its own Get, ending with why one is recommended', async () => {
    show()
    const dialog = await openAll()

    expect(dialog).toHaveAccessibleDescription('Get uses the recommended one.')
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(2)
    expect(within(dialog).getByRole('button', { name: 'Get from Fringe Repo' })).toBeInTheDocument()
    expect(within(dialog).getByText('Labels describe each source’s copy.')).toBeInTheDocument()
    expect((await axe(dialog)).violations.map((violation) => violation.id)).toEqual([])
  })

  it("labels each source's own copy, and says which of them could not be read", async () => {
    show()
    const dialog = await openAll()
    const [first, second] = within(dialog).getAllByRole('listitem')

    expect(first?.querySelector('[data-slot="lockup-labels"]')).toBeNull()
    expect(first?.querySelector('[data-slot="health-dot"]')).toBeNull()
    expect([...second!.querySelectorAll('[data-slot="lockup-label"]')].map((label) => label.textContent)).toEqual([
      'Mature',
      'Tweaked build'
    ])
    expect(second?.querySelector('[data-slot="health-dot"]')).toHaveTextContent('Feed unreachable')
  })

  it('has nothing to open and nothing to recommend where one source carries it', () => {
    show(CARRIERS.slice(0, 1))

    expect(screen.queryByText('Recommended')).toBeNull()
    expect(screen.queryByRole('button', { name: /Listed/ })).toBeNull()
  })

  it('lets “Recommended” go under a name it has no room beside, and never cuts the name for it', () => {
    const view = show()
    const name = view.container.querySelector('[data-slot="available-from-name"]')

    expect(name).toHaveClass('max-w-full')
    expect(name?.closest('[data-slot="available-from-title"]')).toHaveClass('flex-wrap')
  })

  it('marks an official source', () => {
    const [carrier] = CARRIERS
    show([{ ...carrier!, source: { ...carrier!.source, trust: 'official' } }])

    expect(screen.getByRole('img', { name: 'Official' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = show()

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
