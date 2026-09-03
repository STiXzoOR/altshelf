import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { StoreSwitch } from '@/components/storefront/store-switch'
import { render } from '../../helpers/render'

/** Which client's apps the reader wants to see. It writes one preference and one attribute, and nothing else. */

const OPTIONS = [
  { value: 'all', label: 'All stores' },
  { value: 'pal', label: 'AltStore PAL' },
  { value: 'classic', label: 'AltStore Classic' }
] as const

beforeEach(() => localStorage.clear())
afterEach(() => {
  delete document.documentElement.dataset.store
  vi.unstubAllGlobals()
})

describe('store-switch', () => {
  it('starts on every store, because a hub that hides most of itself looks empty', async () => {
    render(<StoreSwitch label='Store' options={OPTIONS} />)

    expect(await screen.findByRole('button', { name: 'All stores', pressed: true })).toBeInTheDocument()
  })

  it('remembers the choice, so the next page opens on it', async () => {
    render(<StoreSwitch label='Store' options={OPTIONS} />)
    await userEvent.click(screen.getByRole('button', { name: 'AltStore PAL' }))

    expect(localStorage.getItem('store')).toBe('"pal"')
  })

  it('tells the page which store is chosen, so rows can hide without JavaScript reaching them', async () => {
    render(<StoreSwitch label='Store' options={OPTIONS} />)
    await userEvent.click(screen.getByRole('button', { name: 'AltStore PAL' }))

    expect(document.documentElement.dataset.store).toBe('pal')
  })

  it('has no axe violations', async () => {
    const view = render(<StoreSwitch label='Store' options={OPTIONS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
