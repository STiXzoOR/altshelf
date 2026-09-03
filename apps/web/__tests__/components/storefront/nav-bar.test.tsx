import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { NavBar } from '@/components/storefront/nav-bar'
import { render } from '../../helpers/render'

/**
 * The iOS collapsing nav bar. It is transparent over a page's large title and takes that title's place once it
 * has scrolled away, which is the whole behaviour: the page never shows the same words twice.
 */

describe('nav-bar', () => {
  it('keeps its title from a reader until the page has scrolled past its own', () => {
    // Announcing it earlier reads the page's heading twice, once as a heading and once as chrome.
    const view = render(<NavBar title='Delta' collapsed={false} />)

    expect(view.container.querySelector('[data-slot="nav-bar-title"]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('offers it once the page has', () => {
    const view = render(<NavBar title='Delta' collapsed />)

    expect(view.container.querySelector('[data-slot="nav-bar-title"]')).not.toHaveAttribute('aria-hidden')
    expect(screen.getByText('Delta')).toBeInTheDocument()
  })

  it('says which state it is in, so the material can fade with it', () => {
    const view = render(<NavBar title='Delta' collapsed />)

    expect(view.container.querySelector('[data-slot="nav-bar"]')).toHaveAttribute('data-collapsed', 'true')
  })

  it('renders the back control as a link, because it goes somewhere', () => {
    render(<NavBar title='Delta' collapsed backHref='/apps' backLabel='Retour' />)

    const back = screen.getByRole('link', { name: 'Retour' })

    expect(back).toHaveAttribute('href', '/apps')
  })

  it('renders no back control at the top of a section', () => {
    render(<NavBar title='Apps' collapsed />)

    expect(screen.queryByRole('link')).toBeNull()
  })

  it('keeps the chevron legible over a tinted header until the bar takes over', () => {
    const view = render(<NavBar title='Delta' collapsed={false} tinted backHref='/apps' backLabel='Back' />)

    expect(view.container.querySelector('[data-slot="nav-bar"]')).toHaveAttribute('data-tinted', 'true')
  })

  it('puts the trailing controls where a page can reach them', () => {
    render(<NavBar title='Delta' collapsed trailing={<button type='button'>Share</button>} />)

    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<NavBar title='Delta' collapsed backHref='/apps' backLabel='Back' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
