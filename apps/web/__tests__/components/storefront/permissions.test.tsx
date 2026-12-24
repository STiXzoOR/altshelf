import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { Permissions } from '@/components/storefront/permissions'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * What an app may reach, in words. Constraint 11 is the whole point of this component: an entitlement key is
 * exactly the reverse-DNS identifier that must never be put in front of a person.
 */

const CARDS = [
  {
    title: 'Privacy',
    text: 'Delta may ask to use the following.',
    items: [{ name: 'Camera', description: 'Scan a game cartridge label.' }]
  },
  {
    title: 'Entitlements',
    text: 'Extra permissions that grant access to system services.',
    items: [
      { name: 'Increased Memory Limit', description: 'Uses more memory than usual.' },
      { name: '3 system entitlements', description: 'com.apple.developer.one\ncom.apple.developer.two' }
    ]
  }
]

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

describe('permissions', () => {
  it('names every card and its explanation', () => {
    render(<Permissions cards={CARDS} okLabel='OK' />)

    expect(screen.getByRole('heading', { name: 'Privacy' })).toBeInTheDocument()
    expect(screen.getByText('Delta may ask to use the following.')).toBeInTheDocument()
  })

  it('shows a readable name for every item and never a raw key', () => {
    render(<Permissions cards={CARDS} okLabel='OK' />)

    expect(screen.getByRole('button', { name: 'Increased Memory Limit' })).toBeInTheDocument()
    expect(screen.queryByText(/com\.apple\.developer/)).toBeNull()
  })

  it("opens the developer's own explanation when an item is pressed", async () => {
    render(<Permissions cards={CARDS} okLabel='OK' />)
    await userEvent.click(screen.getByRole('button', { name: 'Camera' }))

    const dialog = await screen.findByRole('dialog')

    expect(dialog).toHaveAccessibleName('Camera')
    expect(dialog).toHaveTextContent('Scan a game cartridge label.')
  })

  it('closes on the one answer it offers, in the words it was given', async () => {
    render(<Permissions cards={CARDS} okLabel="D'accord" />)
    await userEvent.click(screen.getByRole('button', { name: 'Camera' }))
    await userEvent.click(await screen.findByRole('button', { name: "D'accord" }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('says its answer in the label colour, because the key colour falls short of AA as a word on glass', async () => {
    render(<Permissions cards={CARDS} okLabel='OK' />)
    await userEvent.click(screen.getByRole('button', { name: 'Camera' }))

    expect(await screen.findByRole('button', { name: 'OK' })).not.toHaveClass('text-primary')
  })

  it('scrolls a long explanation over its answer, which a phone on its side has no room for', async () => {
    render(<Permissions cards={CARDS} okLabel='OK' />)
    await userEvent.click(screen.getByRole('button', { name: 'Camera' }))
    const dialog = await screen.findByRole('dialog')

    const scroller = within(dialog).getByText('Scan a game cartridge label.').parentElement
    expect(scroller).toHaveClass('min-h-0', 'overflow-y-auto')
    expect(scroller).not.toContainElement(screen.getByRole('button', { name: 'OK' }))
  })

  it('renders a card with no items as its explanation alone', () => {
    render(
      <Permissions
        cards={[{ title: 'No Privacy Usage Declared', text: 'This app declares none.', items: [] }]}
        okLabel='OK'
      />
    )

    expect(screen.getByText('This app declares none.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<Permissions cards={CARDS} okLabel='OK' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
