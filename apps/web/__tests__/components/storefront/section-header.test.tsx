import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { SectionHeader } from '@/components/storefront/section-header'
import { render } from '../../helpers/render'

/** A shelf's title row: the title, and the link that opens the whole list. */

describe('section-header', () => {
  it('renders the title at the level the page asks for', () => {
    render(<SectionHeader title='New and updated' level={3} />)

    expect(screen.getByRole('heading', { level: 3, name: 'New and updated' })).toBeInTheDocument()
  })

  it('defaults to h2, which is what a section under a page title is', () => {
    render(<SectionHeader title='New and updated' />)

    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
  })

  it('renders no link when the section has nowhere fuller to go', () => {
    render(<SectionHeader title='New and updated' />)

    expect(screen.queryByRole('link')).toBeNull()
  })

  it('names the link for the section it opens, not just "See all"', () => {
    // Six shelves on a page means six links called "See all", which is a screen-reader list of nothing.
    render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)

    expect(screen.getByRole('link', { name: 'See all New and updated' })).toHaveAttribute('href', '/apps')
  })

  it('lets the caller give that name in its own words, because the two do not compose in every language', () => {
    render(
      <SectionHeader
        title='Nouveautés'
        href='/apps'
        linkLabel='Tout voir'
        linkAccessibleLabel='Voir tout : Nouveautés'
      />
    )

    expect(screen.getByRole('link', { name: 'Voir tout : Nouveautés' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** Milestone 4b (§19.6): iOS's title with See all on a phone, `apps.apple.com`'s title-with-chevron from `lg`. */
  describe('with the chevron', () => {
    it('is one link at every width, with the title inside it', () => {
      const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)
      const links = screen.getAllByRole('link')

      expect(links).toHaveLength(1)
      expect(links[0]).toContainElement(screen.getByRole('heading', { level: 2 }))
      expect(view.container.querySelector('[data-slot="section-header-chevron"]')).toHaveClass('hidden', 'lg:inline')
      expect(view.container.querySelector('[data-slot="section-header-link-label"]')).toHaveClass('lg:hidden')
    })

    it('sets the title at the section role', () => {
      render(<SectionHeader title='New and updated' />)

      expect(screen.getByRole('heading', { level: 2 })).toHaveClass(
        'text-2xl',
        'font-bold',
        'lg:text-lg',
        'lg:leading-6'
      )
    })

    it('renders a lede under the title when there is one', () => {
      render(<SectionHeader title='Top sources' lede='The publishers carrying the most.' />)

      expect(screen.getByText('The publishers carrying the most.')).toBeInTheDocument()
    })
  })
})
