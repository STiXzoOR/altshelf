import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { SegmentedLinks } from '@/components/storefront/segmented-links'
import { render } from '../../helpers/render'

/** The segmented control where each choice is a page: links, so it works before any script and a copied link says it. */
const props = {
  label: 'Sort',
  value: 'recent',
  options: [
    { value: 'sources', label: 'Most sources', href: '/categories/utilities' },
    { value: 'recent', label: 'Recently updated', href: '/categories/utilities/recent' }
  ]
} as const

describe('segmented-links', () => {
  it('is a named navigation of links, and says which page this is', () => {
    render(<SegmentedLinks {...props} />)
    const links = within(screen.getByRole('navigation', { name: 'Sort' })).getAllByRole('link')

    expect(
      links.map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')])
    ).toEqual([
      ['Most sources', '/categories/utilities', null],
      ['Recently updated', '/categories/utilities/recent', 'page']
    ])
  })

  it('wears the segmented control’s glass, thumb and heights, and answers a finger 44px high', () => {
    const view = render(<SegmentedLinks {...props} />)

    expect(view.container.querySelector('[data-slot="segmented"]')).toHaveClass(
      'material-glass',
      'h-10.5',
      'desktop:h-9'
    )
    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveClass('aria-[current=page]:material-thumb', 'after:-inset-y-1')
    }
  })

  it('keeps the focus on the choice, whose page draws the control anew, and takes it from nobody else', () => {
    const first = render(<SegmentedLinks {...props} />)
    expect(document.body).toHaveFocus()

    fireEvent.click(screen.getByRole('link', { name: 'Most sources' }))
    first.unmount()
    const second = render(<SegmentedLinks {...props} value='sources' />)
    expect(screen.getByRole('link', { name: 'Most sources' })).toHaveFocus()

    // Once: the same page reached another way starts at its top, as any page does.
    second.unmount()
    render(<SegmentedLinks {...props} value='sources' />)
    expect(document.body).toHaveFocus()
  })

  it('does not remember a press on the order already chosen, whose page does not change', () => {
    const first = render(<SegmentedLinks {...props} />)

    fireEvent.click(screen.getByRole('link', { name: 'Recently updated' }))
    first.unmount()
    render(<SegmentedLinks {...props} />)
    expect(document.body).toHaveFocus()
  })

  it('leaves the focus alone when the choice opens in a tab of its own', () => {
    const first = render(<SegmentedLinks {...props} />)

    fireEvent.click(screen.getByRole('link', { name: 'Most sources' }), { metaKey: true })
    first.unmount()
    render(<SegmentedLinks {...props} value='sources' />)
    expect(document.body).toHaveFocus()
  })

  it('has no axe violations', async () => {
    const view = render(<SegmentedLinks {...props} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
