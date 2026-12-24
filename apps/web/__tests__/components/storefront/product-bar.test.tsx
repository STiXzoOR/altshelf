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
  return {
    view,
    bar: view.container.querySelector('[data-slot="product-bar"]') as HTMLElement,
    pane: view.container.querySelector('[data-slot="product-bar-pane"]') as HTMLElement
  }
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

    expect(shown.bar).toHaveClass('product-bar', 'fixed', 'inset-x-3', 'hidden', 'phone:block')
    expect(shown.pane).toHaveClass('material-glass-thick', 'rounded-full')
  })

  /** Safari on an iPhone paints a flat strip behind the clock beside a fixed element whose own animation moves it. */
  it('moves the glass inside the fixed element, and never the fixed element', () => {
    const shown = renderBar()

    expect(shown.bar.children).toHaveLength(1)
    expect(shown.pane).toHaveClass('product-bar-pane', 'size-full')
    expect(shown.pane).not.toHaveClass('fixed')
  })

  it('leaves a press to the page where its pane has not come yet', () => {
    const shown = renderBar()

    expect(shown.bar).toHaveClass('pointer-events-none')
    expect(shown.pane).toHaveClass('pointer-events-auto')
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
