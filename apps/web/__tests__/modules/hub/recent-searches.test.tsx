import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { RecentSearches } from '@/modules/hub/recent-searches'
import { render } from '../../helpers/render'

const show = (...recent: string[]) => {
  localStorage.setItem('recent-searches', JSON.stringify(recent.join('\n')))
  return render(<RecentSearches heading={<h2>Recent</h2>} label='Recent' clearLabel='Clear' />)
}

afterEach(() => {
  localStorage.clear()
})

describe('recent-searches', () => {
  it('links each to its results, as a pill of glass', async () => {
    show('Delta', 'c++ & more')
    const region = within(await screen.findByRole('region', { name: 'Recent' }))

    expect(region.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Delta', '/apps?q=Delta'],
      ['c++ & more', '/apps?q=c%2B%2B+%26+more']
    ])
    expect(region.getByRole('link', { name: 'Delta' })).toHaveClass('material-glass')
  })

  it('is headed by what the server renders for it', async () => {
    show('Delta')
    const region = within(await screen.findByRole('region', { name: 'Recent' }))

    expect(region.getByRole('heading', { level: 2, name: 'Recent' }).outerHTML).toBe('<h2>Recent</h2>')
  })

  it('is not there without any', () => {
    render(<RecentSearches heading={<h2>Recent</h2>} label='Recent' clearLabel='Clear' />)

    expect(screen.queryByText('Recent')).toBeNull()
  })

  it('goes away on Clear, and the keyboard stays where it was on the page', async () => {
    const user = userEvent.setup()
    show('Delta')
    await user.click(await screen.findByRole('button', { name: 'Clear Recent' }))

    expect(screen.queryByRole('region')).toBeNull()
    expect(document.activeElement).toHaveAttribute('data-slot', 'recent-searches')
  })

  it('has no axe violations', async () => {
    const view = show('Delta')
    await screen.findByRole('region', { name: 'Recent' })

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
