import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { AppRow } from '@/components/storefront/app-row'
import { render } from '../../helpers/render'

/**
 * One app, as a source offers it. The reason it sits on `Item` is the third assertion: the primitive's `render`
 * prop makes the row *be* the link, so there is no wrapper element between the row and its click target and no
 * second control nested inside the first.
 */

function rowIn(container: HTMLElement): HTMLElement {
  const row = container.querySelector('[data-slot="app-row"]')
  if (row === null) {
    throw new Error('no app row rendered')
  }
  return row as HTMLElement
}

describe('app-row', () => {
  it('is the link itself rather than a wrapper around one', () => {
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)
    const link = screen.getByRole('link')

    expect(link).toBe(rowIn(view.container))
    expect(link.querySelector('a')).toBeNull()
  })

  it('is not a link at all when it goes nowhere', () => {
    const view = render(<AppRow listing={DELTA} label='Get' />)

    expect(screen.queryByRole('link')).toBeNull()
    expect(rowIn(view.container).tagName).toBe('DIV')
  })

  it('shows the name and the subtitle', () => {
    render(<AppRow listing={DELTA} label='Get' />)

    expect(screen.getByText('Delta')).toBeInTheDocument()
    expect(screen.getByText('Classic games, one app')).toBeInTheDocument()
  })

  it('falls back to the developer when the publisher gave no subtitle', () => {
    render(<AppRow listing={DOLPHIN} label='Get' />)

    expect(screen.getByText('OatmealDome')).toBeInTheDocument()
  })

  it('makes the name the page heading when the app is what the page is about', () => {
    render(<AppRow listing={DELTA} label='Get' heading />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
  })

  it('carries the attributes the store switch and the filters read', () => {
    const view = render(<AppRow listing={DOLPHIN} label='Get' />)
    const row = rowIn(view.container)

    expect(row.dataset.stores).toBe('pal classic sidestore')
    expect(row.dataset.category).toBe('games')
    expect(row.dataset.name).toContain('dolphinios')
  })

  it('takes the Get label as a prop rather than owning a string', () => {
    render(<AppRow listing={DELTA} label='Obtenir' />)

    expect(screen.getByText('Obtenir')).toBeInTheDocument()
  })

  it('renders that label as text rather than a second control inside the link', () => {
    // Luma's button base is `rounded-4xl` — 26px on a 32px control — so `buttonVariants` alone is the Get pill.
    // A `button` inside an `a` is invalid markup, and axe fails it as `nested-interactive`.
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)

    expect(view.container.querySelector('button')).toBeNull()
    expect(view.container.querySelector('[data-slot="app-row-action"]')?.tagName).toBe('SPAN')
  })

  it('has no axe violations', async () => {
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
