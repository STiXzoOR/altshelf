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

  it('ends the title row with See All in the key colour, named for the section it opens', () => {
    const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See All' />)

    // Six shelves on a page are six links called "See All", which is a screen-reader list of nothing. The visible words
    // come first in the name, as axe's label-content-name-mismatch asks.
    const link = screen.getByRole('link', { name: 'See All, New and updated' })
    expect(link).toHaveAttribute('href', '/apps')
    expect(link).toHaveClass('text-primary', 'text-title-3', 'shrink-0')
    expect(view.container.querySelector('[data-slot="section-header-row"]')).toHaveClass(
      'justify-between',
      'items-baseline'
    )
    expect(view.container.querySelector('svg')).toBeNull()
    // The title is words, and not a second way to the same page.
    expect(link).not.toContainElement(screen.getByRole('heading', { level: 2 }))
  })

  it('answers a finger 44px high', () => {
    render(<SectionHeader title='New and updated' href='/apps' linkLabel='See All' />)

    expect(screen.getByRole('link')).toHaveClass('relative', 'after:absolute', 'after:-inset-y-3')
  })

  it('has no axe violations', async () => {
    const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See All' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  describe('in type and space', () => {
    it('sets the title at the section role', () => {
      render(<SectionHeader title='New and updated' />)

      // §20.6: title-2 at 700 — iOS's 22 on a phone, apps.apple.com's 17 on 22 from `sm`.
      expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-title-2', 'font-bold')
      expect(screen.getByRole('heading', { level: 2 })).not.toHaveClass('text-2xl', 'lg:text-lg')
    })

    it('renders a lede under the title when there is one, at body size, 3px beneath', () => {
      render(<SectionHeader title='Top sources' lede='The publishers carrying the most.' />)

      expect(screen.getByText('The publishers carrying the most.')).toHaveClass(
        'text-body',
        'text-muted-foreground',
        'mt-0.75'
      )
    })

    it('leaves 13px between itself and its shelf, as the App Store does', () => {
      const view = render(<SectionHeader title='Top sources' />)

      expect(view.container.querySelector('[data-slot="section-header"]')).toHaveClass('mb-3.25')
      expect(view.container.querySelector('[data-slot="section-header"]')).not.toHaveClass('mb-3', 'lg:mb-4')
    })
  })
})
