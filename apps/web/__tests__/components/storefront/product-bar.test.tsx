import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { ProductBar } from '@/components/storefront/product-bar'
import { render } from '../../helpers/render'

/** The bar a phone's product page has once its header has scrolled away (the plan's amendment 25). */
function renderBar() {
  const view = render(
    <ProductBar
      title='Delta'
      back={{ href: '/apps', label: 'Back' }}
      icon={<AppIcon app={DELTA.app} size='card' className='size-8' />}
      action={<button type='button'>Get</button>}
    />,
    { device: 'phone' }
  )
  return { view, bar: view.container.querySelector('[data-slot="product-bar"]') as HTMLElement }
}

describe('product-bar', () => {
  it('holds the way back, the icon, the name and Get', () => {
    const shown = renderBar()

    expect(within(shown.bar).getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/apps')
    expect(shown.bar.querySelector('[data-slot="app-icon"]')).not.toBeNull()
    expect(within(shown.bar).getByText('Delta')).toHaveClass('truncate')
    expect(within(shown.bar).getByRole('button', { name: 'Get' })).toBeInTheDocument()
  })

  it('is thick glass, floating at the top of a phone and nowhere else', () => {
    const shown = renderBar()

    expect(shown.bar).toHaveClass('material-glass-thick', 'rounded-full', 'fixed', 'inset-x-3', 'hidden', 'phone:flex')
    expect(shown.bar).toHaveClass('product-bar')
  })

  it('has no name of its own between pages, because one would show the frost of a bar that is still hidden', () => {
    expect(renderBar().bar.className).not.toContain('view-transition')
  })

  it('is one element, so while it is hidden nothing of it is left to take a press', () => {
    const shown = renderBar()

    expect(shown.view.container.querySelectorAll('[class*="product-bar"]')).toHaveLength(1)
    expect(shown.bar.className).not.toMatch(/pointer-events-/)
    // A transition on everything has `visibility` in it, and would keep the link there for a moment.
    expect(within(shown.bar).getByRole('link', { name: 'Back' })).not.toHaveClass('transition-all')
  })

  it('puts no glass inside its glass', () => {
    const shown = renderBar()

    expect(within(shown.bar).getByRole('link', { name: 'Back' }).className).not.toMatch(/material-/)
  })

  it('answers a finger over 44px', () => {
    const shown = renderBar()

    expect(within(shown.bar).getByRole('link', { name: 'Back' })).toHaveClass(
      'size-10',
      'after:absolute',
      'after:-inset-0.5'
    )
  })

  it('says the name without making it a second heading', () => {
    renderBar()

    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('has no axe violations', async () => {
    const shown = renderBar()
    const results = await axe(shown.view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
