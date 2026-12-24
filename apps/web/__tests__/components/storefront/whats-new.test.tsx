import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { WhatsNew } from '@/components/storefront/whats-new'
import { render } from '../../helpers/render'

/**
 * What's New (§19.6): the latest version's notes, clamped, with the version and its date in a column on the right
 * from `lg` and the Version history link as the section's own link.
 */
const NOTES = [
  'Nintendo DS support, with both screens.',
  'A control layout you can move where you like.',
  'Fixed keyboard support on iOS 26.',
  'Fixed the "outdated emulator" error with RetroAchievements.'
].join('\n')

const props = {
  title: "What's New",
  notes: NOTES,
  dateLabel: '8 April 2025',
  versionLabel: 'Version 1.7.1',
  moreLabel: 'More',
  historyHref: '/apps/delta/versions',
  historyLabel: 'Version history',
  emptyLabel: 'No release notes for this version.'
}

describe('whats-new', () => {
  it('is a section titled in the caller’s words, whose link is the version history', () => {
    render(<WhatsNew {...props} />)

    expect(screen.getByRole('heading', { level: 2, name: "What's New" })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: "Version history, What's New" })).toHaveAttribute(
      'href',
      '/apps/delta/versions'
    )
  })

  it('renders the notes through the clamp, three lines deep', () => {
    // The control to expand appears once `text` has measured an overflow, which jsdom cannot; the clamp is the
    // contract this component owns.
    const view = render(<WhatsNew {...props} />)

    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveClass(
      'line-clamp-3',
      'text-body',
      'leading-snug'
    )
    expect(view.container.querySelector('[data-slot="text-body"]')).not.toHaveClass('text-base', 'lg:text-sm')
    expect(view.container.querySelector('[data-slot="text-body"]')).toHaveTextContent('Nintendo DS support')
  })

  it('puts the version and the date in their own column', () => {
    const view = render(<WhatsNew {...props} />)
    const meta = view.container.querySelector('[data-slot="whats-new-meta"]')

    expect(meta).toHaveTextContent('Version 1.7.1')
    expect(meta).toHaveTextContent('8 April 2025')
    // apps.apple.com: the notes take the column and the version and its age sit at the end, secondary, at body.
    expect(meta).toHaveClass('lg:w-1/4', 'lg:text-right', 'text-body', 'text-muted-foreground')
    expect(meta).not.toHaveClass('lg:w-1/3', 'text-sm')
  })

  it('says so, in the caller’s words, when the version has no notes', () => {
    render(<WhatsNew {...props} notes={undefined} />)

    expect(screen.getByText('No release notes for this version.')).toBeInTheDocument()
    expect(screen.queryByText('Nintendo DS support', { exact: false })).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<WhatsNew {...props} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
