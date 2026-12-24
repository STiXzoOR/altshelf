import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA_BETA, DOLPHIN, LABEL_WORDS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { PicksCard } from '@/components/storefront/picks-card'
import { render } from '../../helpers/render'

const props = {
  eyebrow: 'AltStore',
  title: 'Picks from AltStore',
  href: '/sources/altstore',
  listings: [DOLPHIN, DELTA_BETA, PROVENANCE],
  sourceSlug: 'altstore',
  getLabel: 'Get',
  hrefFor: (bundleId: string) => `/apps/${bundleId}`,
  labelWords: LABEL_WORDS
} as const

const slotIn = (container: HTMLElement, slot: string) => container.querySelector(`[data-slot="${slot}"]`)

describe('picks-card', () => {
  it('is a plain card, named for the source and leading to it', () => {
    const view = render(<PicksCard {...props} />)
    const heading = screen.getByRole('heading', { level: 2, name: 'Picks from AltStore' })

    expect(within(heading).getByRole('link')).toHaveAttribute('href', '/sources/altstore')
    expect(slotIn(view.container, 'picks-card-eyebrow')).toHaveTextContent('AltStore')
    expect(slotIn(view.container, 'picks-card')).toHaveClass('bg-card', 'rounded-4xl', 'phone:rounded-3xl')
  })

  it('lists the picks as rows with their Get and their labels, each to its own page', () => {
    render(<PicksCard {...props} />)
    const list = screen.getByRole('list', { name: 'Picks from AltStore' })

    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(within(list).getByRole('link', { name: /Provenance/ })).toHaveAttribute(
      'href',
      '/apps/org.provenance-emu.provenance'
    )
    expect(within(list).getByRole('button', { name: 'Get Provenance' })).toBeInTheDocument()
    expect(within(list).getByText('Beta')).toHaveAttribute('data-slot', 'lockup-label')
  })

  it('has no axe violations', async () => {
    const view = render(<PicksCard {...props} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
