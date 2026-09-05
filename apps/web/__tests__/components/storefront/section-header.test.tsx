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

    // The visible words are the name: axe's label-content-name-mismatch failed the previous "See all New and
    // updated" label because the words on screen were not inside it (review against the preview, 2026-09-04).
    const link = screen.getByRole('link', { name: 'New and updated See all' })
    expect(link).toHaveAttribute('href', '/apps')
    expect(link).not.toHaveAttribute('aria-label')
  })

  it('has no axe violations', async () => {
    const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** §20.6: iOS's title with See all on a phone, `apps.apple.com`'s title-with-chevron from `sm`. */
  describe('with the chevron', () => {
    it('is one link at every width, with the title inside it', () => {
      const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)
      const links = screen.getAllByRole('link')

      expect(links).toHaveLength(1)
      expect(links[0]).toContainElement(screen.getByRole('heading', { level: 2 }))
      expect(view.container.querySelector('[data-slot="section-header-chevron"]')).toHaveClass('hidden', 'sm:inline')
      expect(view.container.querySelector('[data-slot="section-header-link-label"]')).toHaveClass('sm:sr-only')
    })

    it("draws the App Store's chevron: 12px, 6px after the title, moving a pixel along under the pointer", () => {
      const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)
      const chevron = view.container.querySelector('[data-slot="section-header-chevron"]')

      expect(chevron?.querySelector('svg')).toHaveAttribute('width', '12')
      expect(chevron).toHaveClass(
        'ms-1.5',
        'transition-transform',
        'duration-200',
        'ease-out',
        'group-hover/link:translate-x-px'
      )
    })

    it('sets See all on a phone at body size in the key colour, as iOS does', () => {
      const view = render(<SectionHeader title='New and updated' href='/apps' linkLabel='See all' />)

      expect(view.container.querySelector('[data-slot="section-header-link-label"]')).toHaveClass(
        'text-body',
        'text-primary'
      )
    })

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
